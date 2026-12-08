import { describe, expect, it } from 'vitest';
import { assembleGameData } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import type { Character } from '../src/data/types';
import {
  FLAME_LORD_IDS,
  assignToRoute,
  autoAssignRoutes,
  canRecruitOnRoute,
  describeRecruitmentRequirement,
  getFixedRouteMembers,
  getLateJoiningCharacters,
  getPlacementSummary,
  getPlannableCharacters,
  getRecruitingLords,
  getRecruitmentRequirement,
  getRenownMilestones,
  getRouteCapacity,
  getRouteMembers,
  getRouteRecruits,
  removeFromRoute,
  type RecruitmentRequirement,
} from '../src/lib/recruitment';

const data = assembleGameData(readDataDir('data'));
const character = (id: string) => {
  const found = data.characters.find((c) => c.id === id);
  if (!found) throw new Error(`missing character ${id}`);
  return found;
};

/** A hand-made character with no recruitment data unless overridden. */
function makeCharacter(overrides: Partial<Character>): Character {
  return {
    ...character('alexandra'),
    id: 'test',
    name: 'Test',
    isGuest: false,
    isFlameLord: false,
    recruitment: null,
    laterRecruitment: null,
    ...overrides,
  };
}

const requirement = (overrides: Partial<RecruitmentRequirement>): RecruitmentRequirement => ({
  auto: false,
  supportLevel: null,
  renown: null,
  note: null,
  part2: false,
  missable: false,
  ...overrides,
});

describe('who can recruit whom', () => {
  it('lists only routes with a recruitment condition', () => {
    const onlyDietrich = makeCharacter({
      recruitment: { cai: null, dietrich: { renown: 5 }, theodora: null, leda: null },
    });
    expect(getRecruitingLords(onlyDietrich)).toEqual(['dietrich']);
    expect(canRecruitOnRoute(onlyDietrich, 'cai')).toBe(false);
  });

  it('lets Part II joiners be recruited on Dietrich and Leda routes only', () => {
    const partTwo = makeCharacter({ laterRecruitment: { part: 2, text: 'Joins in chapter 2' } });
    expect(getRecruitingLords(partTwo)).toEqual(['dietrich', 'leda']);
    const req = getRecruitmentRequirement(partTwo, 'leda', data);
    expect(req).toMatchObject({ part2: true, missable: true, note: 'Joins in chapter 2' });
    expect(getRecruitmentRequirement(partTwo, 'cai', data)).toBeNull();
  });

  it('splits the roster into plannable and late-joining characters', () => {
    const plannable = getPlannableCharacters(data);
    const late = getLateJoiningCharacters(data);
    expect(plannable.length).toBeGreaterThan(0);
    expect(late.length).toBeGreaterThan(0);
    for (const c of [...plannable, ...late]) expect(c.isGuest).toBe(false);
    const plannableIds = new Set(plannable.map((c) => c.id));
    for (const c of late) {
      expect(plannableIds.has(c.id)).toBe(false);
      expect(getRecruitingLords(c)).toEqual([]);
    }
    for (const c of plannable) expect(getRecruitingLords(c).length).toBeGreaterThan(0);
  });
});

describe('describeRecruitmentRequirement', () => {
  it('describes each kind of requirement', () => {
    expect(describeRecruitmentRequirement(requirement({ auto: true }), 'Leda')).toBe(
      'Joins automatically',
    );
    expect(describeRecruitmentRequirement(requirement({ part2: true }), 'Leda')).toBe(
      'Joins in Part II',
    );
    expect(describeRecruitmentRequirement(requirement({}), 'Leda')).toBe(
      'Requirements not published',
    );
    expect(
      describeRecruitmentRequirement(
        requirement({ supportLevel: 3, renown: 7, note: 'Pay 500G' }),
        'Leda',
      ),
    ).toBe('Support 3 with Leda · Renown 7 · Pay 500G');
  });
});

describe('fixed route members', () => {
  it('puts each Flame Lord first on their own route', () => {
    for (const lordId of FLAME_LORD_IDS) {
      const members = getFixedRouteMembers(data.characters, lordId);
      expect(members[0]).toEqual({ id: lordId, why: 'lord' });
      for (const member of members.slice(1)) {
        expect(canRecruitOnRoute(character(member.id), lordId)).toBe(true);
      }
    }
  });

  it('marks automatic joins and single-route characters', () => {
    const roster = [
      makeCharacter({ id: 'auto', recruitment: { cai: { auto: true } } }),
      makeCharacter({ id: 'only', recruitment: { cai: { renown: 4 }, leda: null } }),
      makeCharacter({
        id: 'later',
        recruitment: { cai: { renown: 4 } },
        laterRecruitment: { part: 3, text: '' },
      }),
      makeCharacter({ id: 'either', recruitment: { cai: { renown: 4 }, leda: { renown: 4 } } }),
    ];
    expect(getFixedRouteMembers(roster, 'cai')).toEqual([
      { id: 'auto', why: 'auto' },
      { id: 'only', why: 'only' },
    ]);
  });
});

describe('route planning', () => {
  const single = makeCharacter({
    id: 'single',
    name: 'Single',
    recruitment: { dietrich: { renown: 3 } },
  });
  const double = makeCharacter({
    id: 'double',
    name: 'Double',
    recruitment: { cai: { renown: 3 }, leda: { renown: 3 } },
  });

  it('refuses routes that cannot recruit the character', () => {
    const plan = { cai: [] };
    const result = assignToRoute(plan, single, 'cai');
    expect(result.plan).toBe(plan);
    expect(result.error).toBe("Single can't be recruited on Cai's Path.");
  });

  it('moves a character between routes without duplicating them', () => {
    const first = assignToRoute({}, double, 'cai').plan;
    expect(first).toEqual({ cai: ['double'] });
    expect(assignToRoute(first, double, 'cai').plan).toEqual({ cai: ['double'] });
    const moved = assignToRoute(first, double, 'leda', 'cai').plan;
    expect(moved).toEqual({ cai: [], leda: ['double'] });
    expect(first).toEqual({ cai: ['double'] });
    expect(removeFromRoute(moved, 'double', 'leda')).toEqual({ cai: [], leda: [] });
  });

  it('lists fixed members before planned ones without duplicates', () => {
    const members = getRouteMembers({ dietrich: ['single', 'extra'] }, 'dietrich', [single]);
    expect(members).toEqual(['single', 'extra']);
  });

  it('auto-assigns the real roster within route capacity', () => {
    const roster = getPlannableCharacters(data);
    const { plan, leftover } = autoAssignRoutes({}, roster, data);
    const placed = getPlacementSummary(plan, roster);
    expect(placed.unplaced.map((c) => c.id).sort()).toEqual(leftover.map((c) => c.id).sort());
    for (const lordId of FLAME_LORD_IDS) {
      for (const id of plan[lordId] ?? [])
        expect(canRecruitOnRoute(character(id), lordId)).toBe(true);
      const fixedCount = getFixedRouteMembers(roster, lordId).length;
      expect(getRouteMembers(plan, lordId, roster).length).toBeLessThanOrEqual(
        Math.max(getRouteCapacity(lordId), fixedCount),
      );
    }
    // Every character appears on at most one route's planned list.
    const planned = FLAME_LORD_IDS.flatMap((lordId) => plan[lordId] ?? []);
    expect(new Set(planned).size).toBe(planned.length);
  });

  it('reports characters that fit nowhere as leftover', () => {
    const crowd = Array.from({ length: 15 }, (_, i) =>
      makeCharacter({ id: `c${i}`, name: `C${i}`, recruitment: { cai: { renown: 5 } } }),
    );
    // Single-route characters are fixed members, so mark them as also joining later.
    const flexible = crowd.map((c) => ({ ...c, laterRecruitment: { part: 3, text: '' } }));
    const { plan, leftover } = autoAssignRoutes({}, flexible, data);
    expect(plan.cai).toHaveLength(13);
    expect(leftover).toHaveLength(2);
  });
});

describe('route recruits and renown milestones', () => {
  it('sorts recruits with automatic joins first, then by renown', () => {
    for (const lordId of FLAME_LORD_IDS) {
      const recruits = getRouteRecruits(data, lordId, 6, []);
      expect(recruits.length).toBeGreaterThan(0);
      const firstNonAuto = recruits.findIndex((r) => !r.auto);
      expect(recruits.slice(firstNonAuto).every((r) => !r.auto)).toBe(true);
      const renowns = recruits.slice(firstNonAuto).map((r) => r.renown ?? 99);
      expect(renowns).toEqual([...renowns].sort((a, b) => a - b));
      for (const r of recruits) {
        if (r.auto) expect(r.renownOk).toBe(true);
        else if (r.renown != null) expect(r.renownOk).toBe(6 >= r.renown);
      }
    }
  });

  it('marks recruited characters and leaves renown unknown without a renown value', () => {
    const recruits = getRouteRecruits(data, 'leda', null, ['mu']);
    expect(recruits.find((r) => r.characterId === 'mu')?.recruited).toBe(true);
    for (const r of recruits.filter((r) => !r.auto)) expect(r.renownOk).toBeNull();
  });

  it('lists renown milestones above the current level only', () => {
    const milestones = getRenownMilestones(data, 'leda', 3);
    const levels = milestones.map((m) => m.level);
    expect(levels.every((level) => level > 3 && level <= 12)).toBe(true);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(milestones.find((m) => m.level === 4)?.exams).toContain('specialty');
    expect(milestones.find((m) => m.level === 8)?.exams).toContain('advanced');
    for (const m of milestones) {
      for (const recruit of m.recruits) {
        expect(character(recruit.characterId).recruitment?.leda?.renown).toBe(m.level);
      }
    }
    expect(getRenownMilestones(data, 'leda', 12)).toEqual([]);
  });
});
