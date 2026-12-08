/**
 * Ability loadout editor for a roster unit: lists the abilities the unit has unlocked
 * (personal, class masteries, skill-rank passives, level abilities), lets the player equip
 * them into the limited slots, and flags equipped abilities that do nothing in the unit's
 * current class.
 */
import { useMemo } from 'react';

import { Badge, Section } from './ui';
import type { Character, GameClass, GameData } from '../data/types';
import { isMountedClass } from '../lib/classFit';
import { capitalize, classNames } from '../lib/format';
import { toggleInList } from '../lib/routeState';
import type { RosterUnit } from '../lib/userState';
import { useApp } from '../state/AppProvider';

/** Weapon word in ability text -> weapon skill id. */
const WEAPON_SKILL_BY_WORD: Record<string, string> = {
  bow: 'bows',
  sword: 'swords',
  spear: 'spears',
  lance: 'spears',
  axe: 'axes',
  gauntlet: 'gauntlets',
};

/** Ability groups whose passives come from movement/authority ranks rather than a set rank. */
const RANK_PASSIVE_GROUPS = new Set(['infantry', 'riding', 'flying', 'heavyArmor', 'authority']);

/** A restriction read from an ability's wording. */
type AbilityCondition =
  | { kind: 'weapon'; skill: string }
  | { kind: 'unitType'; type: string }
  | { kind: 'mounted' }
  | { kind: 'infantry' }
  | { kind: 'class'; classId: string; text: string }
  | { kind: 'command'; command: string };

/** An ability the unit has access to. */
interface AbilityOption {
  id: string;
  name: string;
  effect: string | null;
  from: 'personal' | 'mastery' | 'rank' | 'level';
  fromLabel: string;
  /** Takes an equip slot (personal abilities are always on). */
  slotted: boolean;
  conditions: AbilityCondition[];
}

/** Whether an equipped ability works in the current class, and why not. */
interface LoadoutCheck {
  id: string;
  active: boolean;
  why: string | null;
}

/**
 * Reads restrictions out of an ability's effect text ("when equipped with a bow",
 * "(Cavalry) ...", "while mounted", "if unit is a ...", "when using Dance").
 * `gameClass` is the class the ability comes from, for "if unit is a ..." conditions.
 */
function parseAbilityConditions(
  effect: string | null | undefined,
  gameClass?: GameClass,
): AbilityCondition[] {
  if (!effect) return [];
  const text = effect.toLowerCase();
  const conditions: AbilityCondition[] = [];
  const weaponMatch = /when equipped with an? (bow|sword|spear|lance|axe|gauntlet)/.exec(text);
  if (weaponMatch) {
    conditions.push({
      kind: 'weapon',
      skill: WEAPON_SKILL_BY_WORD[weaponMatch[1]],
    });
  }
  const unitTypeMatch = /^\((infantry|cavalry|flying|armored)\)/.exec(text);
  if (unitTypeMatch) {
    conditions.push({
      kind: 'unitType',
      type: unitTypeMatch[1],
    });
  } else if (/\b(while riding|on horseback|while mounted)\b/.test(text)) {
    conditions.push({
      kind: 'mounted',
    });
  } else if (/\b(on foot|while dismounted)\b/.test(text)) {
    conditions.push({
      kind: 'infantry',
    });
  }
  const classMatch = /if unit is an? ([a-z ]+?)(,|\.|$)/.exec(text);
  if (classMatch && gameClass) {
    conditions.push({
      kind: 'class',
      classId: gameClass.id,
      text: classMatch[1],
    });
  }
  const commandMatch = /when using (dance|charge|sing|song)\b/.exec(text);
  if (commandMatch) {
    conditions.push({
      kind: 'command',
      command: commandMatch[1],
    });
  }
  return conditions;
}

/** Every ability `character` can use given the player's roster record. */
function collectAbilities(character: Character, unit: RosterUnit, data: GameData): AbilityOption[] {
  const abilities: AbilityOption[] = [];
  if (character.personalAbility) {
    abilities.push({
      id: `personal:${character.id}`,
      name: character.personalAbility.name,
      effect: character.personalAbility.effect,
      from: 'personal',
      fromLabel: 'Personal',
      slotted: false,
      conditions: [],
    });
  }
  for (const classId of unit.mastered) {
    const gameClass = data.classes.find((candidate) => candidate.id === classId);
    if (gameClass?.mastery) {
      abilities.push({
        id: `mastery:${gameClass.id}`,
        name: gameClass.mastery.name ?? `${gameClass.name} mastery`,
        effect: gameClass.mastery.effect,
        from: 'mastery',
        fromLabel: `Mastered ${gameClass.name}`,
        slotted: true,
        conditions: parseAbilityConditions(gameClass.mastery.effect, gameClass),
      });
    }
  }

  const rankOrder = data.meta.ranks;
  // When the character lists its passives, only those are known to apply; otherwise every
  // ranked skill ability is a candidate.
  const knownPassiveIds = character.passives;
  const knownPassives = new Set(knownPassiveIds ?? []);
  const rankAbilities = knownPassiveIds
    ? knownPassiveIds
        .map((id) => data.abilities.find((ability) => ability.id === id))
        .filter((ability) => !!ability)
    : data.abilities.filter((ability) => ability.skill && ability.rank);
  const groupPassives = data.abilities.filter(
    (ability) =>
      RANK_PASSIVE_GROUPS.has(ability.group) &&
      !knownPassives.has(ability.id) &&
      !!unit.ranks[ability.group] &&
      !rankAbilities.includes(ability),
  );
  for (const ability of [...rankAbilities, ...groupPassives]) {
    if (ability.skill && ability.rank) {
      const heldRank = unit.ranks[ability.skill];
      if (!heldRank || rankOrder.indexOf(heldRank) < rankOrder.indexOf(ability.rank)) continue;
    }
    const isUnconfirmed = !knownPassives.has(ability.id) && !!knownPassiveIds;
    abilities.push({
      id: `rank:${ability.id}`,
      name: ability.name,
      effect: ability.effect,
      from: 'rank',
      fromLabel: isUnconfirmed
        ? `${ability.group} passive, not confirmed for this unit`
        : ability.skill && ability.rank
          ? `${ability.skill} ${ability.rank}`
          : `${ability.group === 'general' ? 'Skill' : ability.group} passive (rank not published)`,
      slotted: true,
      conditions: parseAbilityConditions(ability.effect),
    });
  }

  for (const levelAbility of character.levelAbilities ?? []) {
    const notReached =
      unit.level != null && levelAbility.level != null && unit.level < levelAbility.level;
    if (notReached) continue;
    abilities.push({
      id: `level:${character.id}:${levelAbility.name}`,
      name: levelAbility.name,
      effect: levelAbility.effect,
      from: 'level',
      fromLabel: levelAbility.level != null ? `Level ${levelAbility.level}` : 'Level',
      slotted: true,
      conditions: parseAbilityConditions(levelAbility.effect),
    });
  }
  return abilities;
}

/**
 * Checks each equipped ability against the unit's class (mounted/infantry, unit type, weapon,
 * class and command conditions) and collects warnings, including too many slotted abilities.
 */
function checkLoadout(
  abilities: AbilityOption[],
  equippedIds: string[],
  gameClass: GameClass | null,
  slots = 5,
): { checks: LoadoutCheck[]; warnings: string[] } {
  const warnings: string[] = [];
  const slottedEquipped = equippedIds.filter(
    (id) => abilities.find((ability) => ability.id === id)?.slotted,
  );
  if (slottedEquipped.length > slots) {
    warnings.push(`${slottedEquipped.length} abilities equipped; only ${slots} fit.`);
  }
  const mounted = gameClass ? isMountedClass(gameClass) : false;

  const checkAbility = (id: string): LoadoutCheck => {
    const ability = abilities.find((candidate) => candidate.id === id);
    if (!ability) {
      return {
        id,
        active: false,
        why: 'No longer available',
      };
    }
    for (const condition of ability.conditions) {
      if (condition.kind === 'mounted' && gameClass && !mounted) {
        return {
          id,
          active: false,
          why: 'Mounted only: off while on foot',
        };
      }
      if (condition.kind === 'infantry' && mounted) {
        return {
          id,
          active: false,
          why: 'Infantry only: off while riding',
        };
      }
      if (
        condition.kind === 'unitType' &&
        gameClass &&
        !(condition.type === 'infantry' ? !mounted : gameClass.unitTypes.includes(condition.type))
      ) {
        return {
          id,
          active: false,
          why: `${capitalize(condition.type)} only: off as a ${gameClass.name}`,
        };
      }
      if (
        condition.kind === 'weapon' &&
        gameClass &&
        !(condition.skill in gameClass.weaponSkills)
      ) {
        return {
          id,
          active: false,
          why: `Needs ${condition.skill}; ${gameClass.name} doesn't use them`,
        };
      }
      if (condition.kind === 'class' && gameClass && gameClass.id !== condition.classId) {
        return {
          id,
          active: false,
          why: `Only as a ${condition.text}`,
        };
      }
      if (
        condition.kind === 'command' &&
        gameClass &&
        !gameClass.abilities.some((classAbility) =>
          classAbility.name.toLowerCase().includes(condition.command),
        )
      ) {
        return {
          id,
          active: false,
          why: `Needs the ${condition.command} command`,
        };
      }
    }
    return {
      id,
      active: true,
      why: null,
    };
  };

  const checks = equippedIds.map(checkAbility);
  const inactiveCount = checks.filter((check) => !check.active).length;
  if (inactiveCount) {
    warnings.push(
      `${inactiveCount} equipped ${inactiveCount === 1 ? 'ability does' : 'abilities do'} nothing in ${gameClass?.name ?? 'this class'}.`,
    );
  }
  return {
    checks,
    warnings,
  };
}

/** Short badge text for a condition. */
function conditionLabel(condition: AbilityCondition): string {
  switch (condition.kind) {
    case 'weapon':
      return `${condition.skill} only`;
    case 'mounted':
      return 'Mounted';
    case 'infantry':
      return 'Infantry';
    case 'unitType':
      return `${capitalize(condition.type)} only`;
    case 'class':
      return condition.text;
    case 'command':
      return condition.command;
  }
}

interface LoadoutEditorProps {
  /** Character id. */
  id: string;
  unit: RosterUnit;
  set: (updater: (unit: RosterUnit) => RosterUnit) => void;
}

/** Ability loadout section of a roster unit: equip checkboxes, slot count and warnings. */
export function LoadoutEditor({ id, unit, set }: LoadoutEditorProps) {
  const { data } = useApp();
  const character = data.characters.find((candidate) => candidate.id === id);
  const slots = data.rules.loadout.abilitySlots ?? 5;
  const gameClass = unit.classId
    ? (data.classes.find((candidate) => candidate.id === unit.classId) ?? null)
    : null;
  // The roster only shows the editor for characters that exist in the data.
  const abilities = useMemo(
    () => collectAbilities(character!, unit, data),
    [character, unit, data],
  );
  const equipped = unit.equipped.filter((abilityId) =>
    abilities.some((ability) => ability.id === abilityId),
  );
  const { checks, warnings } = checkLoadout(abilities, equipped, gameClass, slots);
  const usedSlots = equipped.filter(
    (abilityId) => abilities.find((ability) => ability.id === abilityId)?.slotted,
  ).length;
  const alwaysOn = abilities.filter((ability) => !ability.slotted);
  const equippable = abilities.filter((ability) => ability.slotted);

  return (
    <Section
      title="Ability loadout"
      aside={`${usedSlots} of ${slots} slots${gameClass ? ` \xB7 as ${gameClass.name}` : ''}`}
    >
      {alwaysOn.map((ability) => (
        <p className="mb-2 text-sm" key={ability.id}>
          <span className="font-medium text-ink">{ability.name}</span>{' '}
          <span className="text-ink-faint">personal, always on</span>
          {ability.effect && <span className="block text-ink-soft">{ability.effect}</span>}
        </p>
      ))}
      {equippable.length === 0 ? (
        <p className="text-sm text-ink-soft">
          Master a class, raise a skill rank or reach a level ability to have something to equip.
          Mastered abilities stay with the unit in every class.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {equippable.map((ability) => {
            const isEquipped = equipped.includes(ability.id);
            const check = checks.find((candidate) => candidate.id === ability.id);
            const noSlotLeft = !isEquipped && usedSlots >= slots;
            return (
              <li key={ability.id}>
                <label
                  className={classNames(
                    'flex items-start gap-2 rounded-md border px-3 py-2 text-sm',
                    isEquipped
                      ? check?.active === false
                        ? 'border-weld/50 bg-weld/10'
                        : 'border-moss/40 bg-moss/10'
                      : 'border-thread bg-cloth',
                    noSlotLeft && 'opacity-60',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isEquipped}
                    disabled={noSlotLeft}
                    onChange={(event) =>
                      set((current) => ({
                        ...current,
                        equipped: toggleInList(current.equipped, ability.id, event.target.checked),
                      }))
                    }
                    className="mt-1 accent-madder"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-medium text-ink">{ability.name}</span>{' '}
                    <span className="text-ink-faint">{ability.fromLabel}</span>
                    {ability.conditions.map((condition, index) => (
                      <span className="ml-1.5" key={index}>
                        <Badge tone="woad" title="Read from the ability's wording">
                          {conditionLabel(condition)}
                        </Badge>
                      </span>
                    ))}
                    {ability.effect && (
                      <span className="block text-ink-soft">{ability.effect}</span>
                    )}
                    {isEquipped && check && !check.active && (
                      <span className="block text-weld">{check.why}</span>
                    )}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {warnings.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-sm text-weld">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-ink-faint">
        {'Up to '}
        {slots}
        {
          " equipped; class abilities are free. Passives tagged Infantry, Cavalry, Flying or Armored only work in a class of that type; the tags are the game's own (via Game8)."
        }
      </p>
    </Section>
  );
}
