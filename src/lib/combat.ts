/**
 * Battle forecast calculator: attack speed, weapon effectiveness, range checks and the
 * damage / hit / crit / doubling numbers for one exchange between two units, plus the
 * attacker's chance to defeat the defender.
 */
import type { Spell, Weapon } from '../data/types';

/** The two attack speed formulas in circulation. */
export type AttackSpeedMode = 'add' | 'offset';

/** Description of each attack speed formula, keyed by mode. */
export const ATTACK_SPEED_MODES: Record<AttackSpeedMode, string> = {
  add: 'Spd + Bld − weight (current guides)',
  offset: "Spd − max(0, weight − Bld) (the game's Build description)",
};

/** Flat modifiers added on top of a unit's stats (from skills, terrain, etc.). */
export interface CombatBonus {
  as?: number;
  atk?: number;
  /** Added to Res. */
  rsl?: number;
  /** Added to Def. */
  prt?: number;
  hit?: number;
  avo?: number;
  crit?: number;
}

/** One side of a battle forecast. */
export interface CombatUnit {
  name?: string;
  stats: Record<string, number | null | undefined>;
  weapon?: Weapon | Spell | null;
  unitTypes: string[];
  terrainAvo?: number | null;
  bonus?: CombatBonus;
}

/** Options for {@link forecastCombat}. */
export interface CombatOptions {
  asMode?: AttackSpeedMode;
  /** Distance between the units in tiles. */
  distance?: number;
}

/** Forecast numbers for one side of the exchange. */
export interface CombatSideForecast {
  as: number;
  canAttack: boolean;
  doubles: boolean;
  damage: number;
  hit: number;
  crit: number;
  effective: number;
  magic: boolean;
  /** Expected damage dealt over the exchange, capped at the opponent's HP. */
  expected: number;
  /** Damage dealt if every strike hits (without crits). */
  maxDamage: number;
}

/** Result of {@link forecastCombat}. */
export interface CombatForecast {
  attacker: CombatSideForecast;
  defender: CombatSideForecast;
  /** Chance (percent, one decimal) that the attacker defeats the defender. */
  killChance: number;
  notes: string[];
}

type PreviewRule = 'axe' | 'sword';

/** Per-strike numbers for one unit attacking another. */
interface StrikeStats {
  as: number;
  asD: number;
  canAttack: boolean;
  damage: number;
  hit: number;
  crit: number;
  effective: number;
  magic: boolean;
}

interface Strike {
  who: 'a' | 'd';
  follow: boolean;
}

const isSpell = (item: Weapon | Spell | null | undefined): item is Spell =>
  !!item && 'school' in item;

const orZero = (value: number | null | undefined): number => value ?? 0;

const clamp = (value: number, min = 0, max = 100): number => Math.max(min, Math.min(max, value));

/** Might multiplier of `weapon` against a target with these unit types: 1, 2 or 3 (for "Effective+"). */
function effectivenessMultiplier(
  weapon: Weapon | Spell | null | undefined,
  targetTypes: string[],
): number {
  if (!weapon) return 1;
  let multiplier = 1;
  // Every spell counts as effective against armored units.
  const effects = isSpell(weapon) ? ['Effective vs armored'] : (weapon.effects ?? []);
  for (const effect of effects) {
    const match = /Effective(\+)?\s+vs\.?\s+([a-z]+)/i.exec(effect);
    if (!match) continue;
    const effectiveAgainst = match[2].toLowerCase().replace(/s$/, '');
    const hitsTarget = targetTypes.some(
      (type) =>
        type.toLowerCase().replace(/s$/, '') === effectiveAgainst ||
        (effectiveAgainst === 'beast' && type === 'monster'),
    );
    if (hitsTarget) multiplier = Math.max(multiplier, match[1] ? 3 : 2);
  }
  return multiplier;
}

/** Whether `weapon` reaches a target `distance` tiles away (range "1", "1-2", ...; missing means 1). */
function isInRange(weapon: Weapon | Spell | null | undefined, distance: number): boolean {
  if (!weapon) return false;
  const range = (weapon.range ?? '1').replace(/\s/g, '');
  const [min, max] = range.split('-').map(Number);
  return distance >= (min || 1) && distance <= (max || min || 1);
}

function attackSpeed(unit: CombatUnit, mode: AttackSpeedMode): number {
  const speed = orZero(unit.stats.spd);
  const build = orZero(unit.stats.bld);
  const weight = orZero(unit.weapon?.weight);
  const base = mode === 'add' ? speed + build - weight : speed - Math.max(0, weight - build);
  return base + orZero(unit.bonus?.as);
}

/** Numbers for `attacker` striking `defender`; records preview-only rules it applied in `rulesUsed`. */
function computeStrike(
  attacker: CombatUnit,
  defender: CombatUnit,
  mode: AttackSpeedMode,
  distance: number,
  rulesUsed: PreviewRule[],
): StrikeStats {
  const weapon = attacker.weapon;
  const magic =
    isSpell(weapon) ||
    (!!weapon &&
      !isSpell(weapon) &&
      (weapon.effects ?? []).some((effect) => /magic damage/i.test(effect)));
  const effective = effectivenessMultiplier(weapon, defender.unitTypes);
  const attackerSpeed = attackSpeed(attacker, mode);
  const defenderSpeed = attackSpeed(defender, mode);
  const might = orZero(weapon?.might) * effective;
  const attack =
    orZero(magic ? attacker.stats.mag : attacker.stats.str) + might + orZero(attacker.bonus?.atk);
  const defense = magic
    ? orZero(defender.stats.res) + orZero(defender.bonus?.rsl)
    : orZero(defender.stats.def) + orZero(defender.bonus?.prt);
  let damage = Math.max(0, attack - defense);
  if (weapon && !isSpell(weapon) && weapon.type === 'axes' && damage < 5) {
    damage = 5;
    if (!rulesUsed.includes('axe')) rulesUsed.push('axe');
  }
  const accuracy = magic
    ? Math.floor((orZero(attacker.stats.dex) + orZero(attacker.stats.lck)) / 2)
    : orZero(attacker.stats.dex);
  const evasion = magic
    ? Math.floor((orZero(defender.stats.spd) + orZero(defender.stats.lck)) / 2)
    : defenderSpeed;
  const hit = clamp(
    orZero(weapon?.hit) +
      accuracy +
      orZero(attacker.bonus?.hit) -
      (evasion + orZero(defender.terrainAvo) + orZero(defender.bonus?.avo)),
  );
  const crit = clamp(
    orZero(weapon?.crit) +
      Math.floor((orZero(attacker.stats.dex) + orZero(attacker.stats.lck)) / 2) +
      orZero(attacker.bonus?.crit) -
      orZero(defender.stats.lck),
  );
  return {
    as: attackerSpeed,
    asD: defenderSpeed,
    canAttack: !!weapon && isInRange(weapon, distance),
    damage,
    hit,
    crit,
    effective,
    magic,
  };
}

/**
 * Forecasts one exchange: attacker strikes, defender counters, then follow-ups for whoever
 * is 4+ AS faster. Expected damage accounts for hit and crit (x3); the kill chance only
 * considers whether the attacker's strikes hit.
 */
export function forecastCombat(
  attacker: CombatUnit,
  defender: CombatUnit,
  options: CombatOptions = {},
): CombatForecast {
  const mode = options.asMode ?? 'add';
  const distance = options.distance ?? 1;
  const rulesUsed: PreviewRule[] = [];
  const attackerStrike = computeStrike(attacker, defender, mode, distance, rulesUsed);
  const defenderStrike = computeStrike(defender, attacker, mode, distance, rulesUsed);
  const attackerDoubles = attackerStrike.canAttack && attackerStrike.as - defenderStrike.as >= 4;
  const defenderDoubles = defenderStrike.canAttack && defenderStrike.as - attackerStrike.as >= 4;
  const wieldsSword = (unit: CombatUnit) =>
    !!unit.weapon && !isSpell(unit.weapon) && unit.weapon.type === 'swords';

  const strikes: Strike[] = [];
  if (attackerStrike.canAttack) strikes.push({ who: 'a', follow: false });
  if (defenderStrike.canAttack) strikes.push({ who: 'd', follow: false });
  if (attackerDoubles) strikes.push({ who: 'a', follow: true });
  if (defenderDoubles) strikes.push({ who: 'd', follow: true });

  const attackerHp = orZero(attacker.stats.hp);
  const defenderHp = orZero(defender.stats.hp);
  // Total damage dealt to the defender -> probability; strikes stop once the defender is down.
  let damageDistribution = new Map<number, number>([[0, 1]]);
  let attackerExpected = 0;
  let defenderExpected = 0;
  let attackerMax = 0;
  let defenderMax = 0;

  for (const strike of strikes) {
    const stats = strike.who === 'a' ? attackerStrike : defenderStrike;
    const striker = strike.who === 'a' ? attacker : defender;
    let damage = stats.damage;
    if (strike.follow && wieldsSword(striker)) {
      damage = Math.floor(damage * 1.2);
      if (!rulesUsed.includes('sword')) rulesUsed.push('sword');
    }
    const hitChance = stats.hit / 100;
    const critChance = stats.crit / 100;
    const expected = hitChance * ((1 - critChance) * damage + critChance * damage * 3);
    if (strike.who === 'a') {
      attackerExpected += expected;
      attackerMax += damage;
      const next = new Map<number, number>();
      for (const [dealt, probability] of damageDistribution) {
        if (dealt >= defenderHp) {
          next.set(dealt, (next.get(dealt) ?? 0) + probability);
          continue;
        }
        next.set(dealt + damage, (next.get(dealt + damage) ?? 0) + probability * hitChance);
        next.set(dealt, (next.get(dealt) ?? 0) + probability * (1 - hitChance));
      }
      damageDistribution = next;
    } else {
      defenderExpected += expected;
      defenderMax += damage;
    }
  }

  let killProbability = 0;
  if (defenderHp > 0) {
    for (const [dealt, probability] of damageDistribution) {
      if (dealt >= defenderHp) killProbability += probability;
    }
  }

  const sideForecast = (
    stats: StrikeStats,
    doubles: boolean,
    expected: number,
    maxDamage: number,
    opponentHp: number,
  ): CombatSideForecast => ({
    as: stats.as,
    canAttack: stats.canAttack,
    doubles,
    damage: stats.damage,
    hit: stats.hit,
    crit: stats.crit,
    effective: stats.effective,
    magic: stats.magic,
    expected: opponentHp > 0 ? Math.min(expected, opponentHp) : expected,
    maxDamage,
  });
  const notes = rulesUsed.map((rule) =>
    rule === 'axe'
      ? 'Axes always deal at least 5 damage when they hit (preview data, unverified).'
      : 'Swords deal \xD71.2 on a follow-up (preview data, unverified).',
  );

  return {
    attacker: sideForecast(
      attackerStrike,
      attackerDoubles,
      attackerExpected,
      attackerMax,
      defenderHp,
    ),
    defender: sideForecast(
      defenderStrike,
      defenderDoubles,
      defenderExpected,
      defenderMax,
      attackerHp,
    ),
    killChance: Math.round(killProbability * 1e3) / 10,
    notes,
  };
}
