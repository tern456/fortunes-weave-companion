/**
 * Damage calculator (`/calc`): set up two combatants (unit, class, weapon, unit types, stats
 * and terrain) and show the battle forecast from `lib/combat`, plus the formulas it uses.
 */
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { SegmentedControl, Badge, Section, PageHeader } from '../components/ui';
import type { Spell, Weapon } from '../data/types';
import { forecastCombat, ATTACK_SPEED_MODES } from '../lib/combat';
import type {
  AttackSpeedMode,
  CombatForecast,
  CombatSideForecast,
  CombatUnit,
} from '../lib/combat';
import { classNames } from '../lib/format';
import { STAT_LABELS } from '../lib/labels';
import { getRosterUnit } from '../lib/routeState';
import type { RosterUnit } from '../lib/userState';
import { useApp } from '../state/AppProvider';

const COMBAT_STATS = ['hp', 'str', 'mag', 'spd', 'dex', 'def', 'res', 'lck', 'bld'];
const UNIT_TYPES = ['infantry', 'cavalry', 'flying', 'armored', 'beast', 'monster'];

/** Where a picked unit's stats came from. */
type StatSource = 'roster' | 'base' | 'none';

/** One side's inputs. */
interface CombatantSetup {
  /** '' for a generic unit. */
  characterId: string;
  statSource: StatSource | null;
  classId: string;
  /** Weapon id, `spell:<id>` for an attack spell, or '' for unarmed. */
  weaponId: string;
  stats: Record<string, number>;
  /** Terrain avoid bonus. */
  terrain: number;
  types: string[];
}

/** An entry of the weapon dropdown: a weapon or an attack spell. */
interface ArmOption {
  id: string;
  label: string;
  item: Weapon | Spell;
}

const createDefaultSetup = (): CombatantSetup => ({
  characterId: '',
  statSource: null,
  classId: '',
  weaponId: 'iron-sword',
  stats: {
    hp: 30,
    str: 12,
    mag: 4,
    spd: 9,
    dex: 9,
    def: 8,
    res: 4,
    lck: 6,
    bld: 5,
  },
  terrain: 0,
  types: ['infantry'],
});

/** The damage calculator page. */
export function CalculatorPage() {
  const { data, profile } = useApp();
  const [attacker, setAttacker] = useState(createDefaultSetup);
  const [defender, setDefender] = useState<CombatantSetup>(() => ({
    ...createDefaultSetup(),
    weaponId: 'iron-axe',
    stats: {
      hp: 28,
      str: 11,
      mag: 0,
      spd: 6,
      dex: 6,
      def: 6,
      res: 2,
      lck: 3,
      bld: 6,
    },
  }));
  const [asMode, setAsMode] = useState<AttackSpeedMode>('add');
  const [distance, setDistance] = useState<'1' | '2'>('1');

  const arms = useMemo((): ArmOption[] => {
    const weapons = data.weapons
      .filter((weapon) => weapon.might != null)
      .map((weapon) => ({
        id: weapon.id,
        label: `${weapon.name} (${weapon.type})`,
        item: weapon,
      }));
    const spells = data.spells
      .filter((spell) => spell.category === 'attack' && spell.might != null)
      .map((spell) => ({
        id: `spell:${spell.id}`,
        label: `${spell.name} (spell)`,
        item: spell,
      }));
    return [...weapons, ...spells];
  }, [data.weapons, data.spells]);

  const findArm = (id: string) => arms.find((arm) => arm.id === id)?.item ?? null;

  const toCombatUnit = (
    setup: CombatantSetup,
    fallbackName: string,
  ): CombatUnit & { name: string } => ({
    name:
      data.characters.find((character) => character.id === setup.characterId)?.name ?? fallbackName,
    stats: setup.stats,
    weapon: findArm(setup.weaponId),
    unitTypes: setup.types,
    terrainAvo: setup.terrain,
  });

  const forecast = forecastCombat(
    toCombatUnit(attacker, 'Attacker'),
    toCombatUnit(defender, 'Defender'),
    {
      asMode,
      distance: Number(distance),
    },
  );
  const formulas = data.rules.combat.formulas;
  const getRoster = (characterId: string) => getRosterUnit(profile, profile.route, characterId);

  return (
    <>
      <PageHeader
        title="Damage calculator"
        sub="Pick a unit, a weapon and an enemy to see attack speed, doubling, hit, crit and damage. Doubling, effective damage and ×3 crits are confirmed for Fortune's Weave; damage, hit and crit math is borrowed from Three Houses until someone confirms it."
      />
      <div className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        <SegmentedControl<'1' | '2'>
          label="Distance"
          value={distance}
          onChange={setDistance}
          options={[
            {
              value: '1',
              label: 'Adjacent',
            },
            {
              value: '2',
              label: '2 tiles',
            },
          ]}
        />
        <label className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <span className="text-ink-soft">Attack speed</span>
          <select
            aria-label="Attack speed formula"
            value={asMode}
            onChange={(event) => setAsMode(event.target.value as AttackSpeedMode)}
            className="min-w-0 max-w-full rounded-md border border-thread bg-cloth px-2 py-1 text-ink"
          >
            {(Object.keys(ATTACK_SPEED_MODES) as AttackSpeedMode[]).map((mode) => (
              <option value={mode} key={mode}>
                {ATTACK_SPEED_MODES[mode]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <CombatantPanel
          title="Your unit"
          setup={attacker}
          setSetup={setAttacker}
          arms={arms}
          getRosterUnit={getRoster}
        />
        <ForecastPanel
          forecast={forecast}
          attackerName={toCombatUnit(attacker, 'Your unit').name}
          defenderName={toCombatUnit(defender, 'Enemy').name}
          attackerHp={attacker.stats.hp}
          defenderHp={defender.stats.hp}
        />
        <CombatantPanel
          title="Enemy"
          setup={defender}
          setSetup={setDefender}
          arms={arms}
          getRosterUnit={getRoster}
        />
      </div>
      <Section title="How it's calculated" aside="Sources in each line">
        <ul className="space-y-2 text-sm">
          {formulas.map((formula, index) => (
            <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={index}>
              <span className="flex flex-wrap items-baseline gap-2">
                {formula.confirmed ? (
                  <Badge tone="moss">Confirmed</Badge>
                ) : (
                  <Badge tone="warn">Assumed</Badge>
                )}
                <span className="font-mono text-[13px] text-ink">{formula.formula}</span>
              </span>
              {formula.note && <span className="mt-1 block text-ink-soft">{formula.note}</span>}
              <a
                href={formula.source}
                target="_blank"
                rel="noreferrer"
                className="mt-0.5 block truncate text-xs text-woad underline"
              >
                {formula.source}
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

interface CombatantPanelProps {
  title: string;
  setup: CombatantSetup;
  setSetup: (updater: (setup: CombatantSetup) => CombatantSetup) => void;
  arms: ArmOption[];
  /** The player's roster entry for a character on the current route. */
  getRosterUnit: (characterId: string) => RosterUnit;
}

/** Inputs for one combatant. Picking a unit loads its roster (or published base) stats and class. */
function CombatantPanel({ title, setup, setSetup, arms, getRosterUnit }: CombatantPanelProps) {
  const { data } = useApp();

  const pickCharacter = (characterId: string) => {
    const character = data.characters.find((candidate) => candidate.id === characterId);
    if (!character) {
      setSetup((current) => ({
        ...current,
        characterId: '',
      }));
      return;
    }
    const rosterUnit = getRosterUnit(characterId);
    const hasRosterStats = Object.values(rosterUnit.stats).some((value) => value != null);
    const sourceStats = hasRosterStats ? rosterUnit.stats : (character.baseStats ?? {});
    const statSource: StatSource = hasRosterStats
      ? 'roster'
      : character.baseStats
        ? 'base'
        : 'none';
    // Keep the current value for any stat the source doesn't know.
    const stats = {
      ...setup.stats,
    };
    for (const stat of COMBAT_STATS) {
      const value = sourceStats[stat];
      if (value != null) stats[stat] = value;
    }
    const classId = rosterUnit.classId ?? character.startingClass ?? '';
    const gameClass = data.classes.find((candidate) => candidate.id === classId);
    setSetup((current) => ({
      ...current,
      characterId,
      statSource,
      stats,
      classId: gameClass?.id ?? '',
      types: gameClass?.unitTypes.length ? gameClass.unitTypes : current.types,
    }));
  };

  const pickClass = (classId: string) => {
    const gameClass = data.classes.find((candidate) => candidate.id === classId);
    setSetup((current) => ({
      ...current,
      classId,
      types: gameClass?.unitTypes.length ? gameClass.unitTypes : current.types,
    }));
  };

  return (
    <section className="rounded-lg border border-thread bg-cloth p-4">
      <h2 className="mb-3 font-display text-xl text-ink">{title}</h2>
      <div className="space-y-2 text-sm">
        <FieldRow label="Unit">
          <select
            aria-label={`${title} unit`}
            value={setup.characterId}
            onChange={(event) => pickCharacter(event.target.value)}
            className="w-full rounded-md border border-thread bg-bg px-2 py-1 text-ink"
          >
            <option value="">Generic</option>
            {data.characters.map((character) => (
              <option value={character.id} key={character.id}>
                {character.name}
              </option>
            ))}
          </select>
        </FieldRow>
        <FieldRow label="Class">
          <select
            aria-label={`${title} class`}
            value={setup.classId}
            onChange={(event) => pickClass(event.target.value)}
            className="w-full rounded-md border border-thread bg-bg px-2 py-1 text-ink"
          >
            <option value="">Not set</option>
            {data.classes.map((gameClass) => (
              <option value={gameClass.id} key={gameClass.id}>
                {gameClass.name}
              </option>
            ))}
          </select>
        </FieldRow>
        <FieldRow label="Weapon">
          <select
            aria-label={`${title} weapon`}
            value={setup.weaponId}
            onChange={(event) =>
              setSetup((current) => ({
                ...current,
                weaponId: event.target.value,
              }))
            }
            className="w-full rounded-md border border-thread bg-bg px-2 py-1 text-ink"
          >
            <option value="">Unarmed</option>
            {arms.map((arm) => (
              <option value={arm.id} key={arm.id}>
                {arm.label}
              </option>
            ))}
          </select>
        </FieldRow>
        <FieldRow label="Type">
          <span className="flex flex-wrap gap-1">
            {UNIT_TYPES.map((type) => {
              const isSelected = setup.types.includes(type);
              return (
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setSetup((current) => ({
                      ...current,
                      types: isSelected
                        ? current.types.filter((other) => other !== type)
                        : [...current.types, type],
                    }))
                  }
                  className={classNames(
                    'rounded-md border px-2 py-0.5 text-xs',
                    isSelected ? 'border-ink bg-ink text-cloth' : 'border-thread text-ink-soft',
                  )}
                  key={type}
                >
                  {type}
                </button>
              );
            })}
          </span>
        </FieldRow>
        <div className="grid grid-cols-5 gap-x-2 gap-y-2 pt-1">
          {setup.characterId && setup.statSource && (
            <p
              className={classNames(
                'col-span-5 text-xs',
                setup.statSource === 'none' ? 'text-weld' : 'text-ink-faint',
              )}
            >
              {setup.statSource === 'roster'
                ? 'Stats from your roster.'
                : setup.statSource === 'base'
                  ? 'Published base stats; add your real ones on the Roster.'
                  : 'No published stats for this unit yet: enter what your game shows.'}
            </p>
          )}
          {COMBAT_STATS.map((stat) => (
            <label
              className="flex min-w-0 flex-col items-center gap-0.5 text-xs text-ink-soft"
              key={stat}
            >
              {STAT_LABELS[stat]}
              <input
                type="number"
                aria-label={`${title} ${STAT_LABELS[stat]}`}
                value={setup.stats[stat]}
                onChange={(event) =>
                  setSetup((current) => ({
                    ...current,
                    stats: {
                      ...current.stats,
                      [stat]: Number(event.target.value) || 0,
                    },
                  }))
                }
                className="w-full min-w-0 rounded-md border border-thread bg-bg px-1 py-1 text-center text-sm tabular text-ink"
              />
            </label>
          ))}
          <label
            className="flex min-w-0 flex-col items-center gap-0.5 text-xs text-ink-soft"
            title="Terrain avoid: Thicket +20 or +30 depending on the source"
          >
            Terrain
            <input
              type="number"
              aria-label={`${title} terrain avoid`}
              value={setup.terrain}
              onChange={(event) =>
                setSetup((current) => ({
                  ...current,
                  terrain: Number(event.target.value) || 0,
                }))
              }
              className="w-full min-w-0 rounded-md border border-thread bg-bg px-1 py-1 text-center text-sm tabular text-ink"
            />
          </label>
        </div>
      </div>
    </section>
  );
}

/** A labelled form row: label on the left, control on the right. */
function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2">
      <span className="text-ink-soft">{label}</span>
      {children}
    </label>
  );
}

interface ForecastPanelProps {
  forecast: CombatForecast;
  attackerName: string;
  defenderName: string;
  attackerHp: number;
  defenderHp: number;
}

/** The forecast table between the two combatant panels. */
function ForecastPanel({
  forecast,
  attackerName,
  defenderName,
  attackerHp,
  defenderHp,
}: ForecastPanelProps) {
  const { attacker, defender } = forecast;
  const renderRow = (label: string, left: ReactNode, right: ReactNode, title?: string) => (
    <tr className="border-b border-thread/60" title={title}>
      <td className="py-1.5 text-right font-display text-xl tabular text-ink">{left}</td>
      <td className="px-3 py-1.5 text-center text-sm text-ink-soft">{label}</td>
      <td className="py-1.5 text-left font-display text-xl tabular text-ink">{right}</td>
    </tr>
  );
  const damageText = (side: CombatSideForecast) =>
    side.canAttack ? `${side.damage}${side.doubles ? ' \xD72' : ''}` : '–';
  const effectiveText = (multiplier: number) => (multiplier > 1 ? `\xD7${multiplier} Mt` : '–');
  const attackerHpAfter = Math.max(0, attackerHp - defender.maxDamage);
  const defenderHpAfter = Math.max(0, defenderHp - attacker.maxDamage);

  return (
    <section className="rounded-lg border border-madder/40 bg-cloth p-4">
      <div className="mb-2 flex justify-between gap-2 text-sm">
        <span className="font-medium text-ink">{attackerName}</span>
        <span className="font-medium text-ink">{defenderName}</span>
      </div>
      <table className="w-full">
        <tbody>
          {renderRow('HP after', attackerHpAfter, defenderHpAfter, 'If every hit lands, no crits')}
          {renderRow('Damage', damageText(attacker), damageText(defender))}
          {renderRow(
            'Hit',
            attacker.canAttack ? attacker.hit : '–',
            defender.canAttack ? defender.hit : '–',
          )}
          {renderRow(
            'Crit',
            attacker.canAttack ? attacker.crit : '–',
            defender.canAttack ? defender.crit : '–',
          )}
          {renderRow('Atk speed', attacker.as, defender.as)}
          {renderRow(
            'Effective',
            effectiveText(attacker.effective),
            effectiveText(defender.effective),
          )}
          {renderRow(
            'Expected dmg',
            attacker.expected.toFixed(1),
            defender.expected.toFixed(1),
            'Average over hit and crit chances',
          )}
        </tbody>
      </table>
      <p className="mt-3 text-center text-sm">
        <span className="text-ink-soft">
          {'Chance to defeat '}
          {defenderName}
          {' this exchange: '}
        </span>
        <span
          className={classNames(
            'font-display text-2xl tabular',
            forecast.killChance >= 90
              ? 'text-moss'
              : forecast.killChance > 0
                ? 'text-weld'
                : 'text-ink-faint',
          )}
        >
          {forecast.killChance}%
        </span>
      </p>
      <ul className="mt-2 space-y-1 text-xs text-ink-faint">
        {!defender.canAttack && (
          <li>
            {defenderName}
            {" can't counter at this range."}
          </li>
        )}
        {attacker.doubles && (
          <li>
            {attackerName}
            {' attacks twice (4+ attack speed lead).'}
          </li>
        )}
        {defender.doubles && (
          <li>
            {defenderName}
            {' attacks twice (4+ attack speed lead).'}
          </li>
        )}
        {(attacker.magic || defender.magic) && (
          <li>Magic hits Res, uses (Dex+Lck)/2 for hit and (Spd+Lck)/2 for avoid.</li>
        )}
        {forecast.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
        <li>Kill chance ignores crits; a crit does ×3.</li>
      </ul>
    </section>
  );
}
