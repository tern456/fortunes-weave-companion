import { describe, expect, it } from 'vitest';
import { assembleGameData } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import type { Spell, Weapon } from '../src/data/types';
import { forecastCombat, type CombatUnit } from '../src/lib/combat';

const data = assembleGameData(readDataDir('data'));

function weapon(overrides: Partial<Weapon>): Weapon {
  return {
    id: 'test-weapon',
    name: 'Test Weapon',
    sources: [],
    verified: false,
    since: '1.0.0',
    type: 'swords',
    rank: null,
    might: 5,
    hit: 90,
    crit: 0,
    weight: 0,
    range: '1',
    uses: null,
    effects: [],
    obtain: [],
    ...overrides,
  } as Weapon;
}

function unit(stats: Record<string, number>, overrides: Partial<CombatUnit> = {}): CombatUnit {
  return {
    stats: { hp: 30, str: 10, mag: 0, dex: 10, spd: 10, def: 5, res: 0, lck: 0, bld: 5, ...stats },
    weapon: weapon({}),
    unitTypes: ['infantry'],
    ...overrides,
  };
}

describe('forecastCombat', () => {
  it('computes physical damage, hit and crit', () => {
    const result = forecastCombat(unit({}), unit({}));
    // 10 str + 5 might - 5 def
    expect(result.attacker.damage).toBe(10);
    // 90 hit + 10 dex - AS (10 spd + 5 bld - 0 weight)
    expect(result.attacker.hit).toBe(85);
    expect(result.attacker.crit).toBe(5);
    expect(result.attacker.magic).toBe(false);
  });

  it('clamps hit to 0-100', () => {
    const result = forecastCombat(unit({ dex: 50 }), unit({ spd: 0, bld: 0 }));
    expect(result.attacker.hit).toBe(100);
    const miss = forecastCombat(unit({ dex: 0 }), unit({ spd: 200 }));
    expect(miss.attacker.hit).toBe(0);
  });

  it('supports both attack speed modes', () => {
    const heavy = weapon({ weight: 12 });
    const attacker = unit({ spd: 10, bld: 5 }, { weapon: heavy });
    expect(forecastCombat(attacker, unit({}), { asMode: 'add' }).attacker.as).toBe(3);
    expect(forecastCombat(attacker, unit({}), { asMode: 'offset' }).attacker.as).toBe(3);
    const light = unit({ spd: 10, bld: 8 }, { weapon: weapon({ weight: 4 }) });
    expect(forecastCombat(light, unit({}), { asMode: 'add' }).attacker.as).toBe(14);
    expect(forecastCombat(light, unit({}), { asMode: 'offset' }).attacker.as).toBe(10);
  });

  it('doubles only with a 4+ AS lead', () => {
    expect(forecastCombat(unit({ spd: 14 }), unit({})).attacker.doubles).toBe(true);
    expect(forecastCombat(unit({ spd: 13 }), unit({})).attacker.doubles).toBe(false);
    expect(forecastCombat(unit({}), unit({ spd: 14 })).defender.doubles).toBe(true);
  });

  it('applies effectiveness x2 and Effective+ x3, with plural and beast/monster matching', () => {
    const spear = weapon({ type: 'spears', effects: ['Effective vs cavalry'] });
    const target = unit({}, { unitTypes: ['Cavalry'] });
    expect(forecastCombat(unit({}, { weapon: spear }), target).attacker.effective).toBe(2);
    // 10 str + 5 * 2 - 5 def
    expect(forecastCombat(unit({}, { weapon: spear }), target).attacker.damage).toBe(15);

    const plus = weapon({ effects: ['Effective+ vs. cavalry'] });
    expect(forecastCombat(unit({}, { weapon: plus }), target).attacker.effective).toBe(3);

    const beastSlayer = weapon({ effects: ['Effective vs beasts'] });
    const monster = unit({}, { unitTypes: ['monster'] });
    expect(forecastCombat(unit({}, { weapon: beastSlayer }), monster).attacker.effective).toBe(2);
    expect(forecastCombat(unit({}, { weapon: beastSlayer }), unit({})).attacker.effective).toBe(1);
  });

  it('treats spells as magic and effective against armored units', () => {
    const fire = data.spells.find(
      (spell) => spell.category === 'attack' && spell.might != null,
    ) as Spell;
    const mage = unit({ mag: 12, dex: 8, lck: 4 }, { weapon: fire });
    const knight = unit({ res: 3, spd: 2, lck: 0 }, { unitTypes: ['armored'] });
    const result = forecastCombat(mage, knight, { distance: 1 });
    expect(result.attacker.magic).toBe(true);
    expect(result.attacker.effective).toBe(2);
    expect(result.attacker.damage).toBe(Math.max(0, 12 + (fire.might ?? 0) * 2 - 3));
    // Magic hit uses (dex + lck) / 2 against (spd + lck) / 2.
    expect(result.attacker.hit).toBe(Math.max(0, Math.min(100, (fire.hit ?? 0) + 6 - 1)));
  });

  it('respects weapon range', () => {
    const bow = weapon({ type: 'bows', range: '2' });
    const archer = unit({}, { weapon: bow });
    const result = forecastCombat(archer, unit({}), { distance: 2 });
    expect(result.attacker.canAttack).toBe(true);
    expect(result.defender.canAttack).toBe(false);
    expect(forecastCombat(archer, unit({}), { distance: 1 }).attacker.canAttack).toBe(false);
    const ranged = weapon({ range: '1 - 2' });
    expect(
      forecastCombat(unit({}, { weapon: ranged }), unit({}), { distance: 2 }).attacker.canAttack,
    ).toBe(true);
    expect(forecastCombat(unit({}, { weapon: null }), unit({})).attacker.canAttack).toBe(false);
  });

  it('gives axes a 5-damage floor and swords x1.2 on follow-ups, with notes', () => {
    const axe = weapon({ type: 'axes', might: 1 });
    const result = forecastCombat(unit({ str: 0 }, { weapon: axe }), unit({ def: 20 }));
    expect(result.attacker.damage).toBe(5);
    expect(result.notes).toEqual([
      'Axes always deal at least 5 damage when they hit (preview data, unverified).',
    ]);

    const fast = forecastCombat(unit({ spd: 20 }), unit({}));
    // 10 on the first hit, floor(10 * 1.2) on the follow-up
    expect(fast.attacker.maxDamage).toBe(22);
    expect(fast.notes).toEqual(['Swords deal \xD71.2 on a follow-up (preview data, unverified).']);
  });

  it('computes kill chance from the attacker hits only', () => {
    const sure = weapon({ hit: 200 });
    // One guaranteed 10-damage hit against 10 HP.
    expect(forecastCombat(unit({}, { weapon: sure }), unit({ hp: 10 })).killChance).toBe(100);
    // 85% hit, needs both hits of a double to kill 20 HP: 0.85 * 0.85.
    const result = forecastCombat(
      unit({ spd: 14 }, { weapon: weapon({ type: 'lances' }) }),
      unit({ hp: 20 }),
    );
    expect(result.attacker.hit).toBe(85);
    expect(result.killChance).toBe(Math.round(0.85 * 0.85 * 1000) / 10);
    expect(forecastCombat(unit({}), unit({ hp: 0 })).killChance).toBe(0);
  });

  it('caps expected damage at the opponent HP', () => {
    const result = forecastCombat(
      unit({ str: 50 }, { weapon: weapon({ hit: 200 }) }),
      unit({ hp: 10 }),
    );
    expect(result.attacker.expected).toBe(10);
    expect(result.attacker.maxDamage).toBe(50);
  });

  it('works with real weapons from the data', () => {
    const iron = data.weapons.find((w) => w.id === 'iron-spear')!;
    const result = forecastCombat(unit({}, { weapon: iron }), unit({}, { unitTypes: ['cavalry'] }));
    expect(result.attacker.effective).toBe(2);
    expect(result.attacker.damage).toBe(10 + (iron.might ?? 0) * 2 - 5);
  });
});
