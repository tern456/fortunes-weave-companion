import { describe, expect, it } from 'vitest';
import { assembleGameData } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import type { Deadline, GameData, Missable } from '../src/data/types';
import {
  getChapterDeadlines,
  getPreDeadlineChecklist,
  getRouteMissables,
  isNearEndOfPartOne,
  parseGameDate,
} from '../src/lib/calendar';

const data = assembleGameData(readDataDir('data'));

const deadline = (chapter: number, date: string | null): Deadline =>
  ({
    id: `r-ch${chapter}`,
    name: `ch${chapter}`,
    route: 'r',
    chapter,
    freeFrom: null,
    date,
  }) as Deadline;

const missable = (route: string, part: number, chapter: number | null): Missable =>
  ({ id: `${route}-${part}-${chapter}`, name: 'm', route, part, chapter }) as Missable;

const fixture = {
  routes: [],
  deadlines: [deadline(3, '6/1'), deadline(1, '4/10'), deadline(2, '5/1'), deadline(1, '1/1')].map(
    (d, i) => (i === 3 ? { ...d, route: 'other' } : d),
  ),
  missables: [
    missable('r', 1, 2),
    missable('all', 1, 2),
    missable('r', 2, 2),
    missable('other', 1, 2),
  ],
} as unknown as GameData;

describe('parseGameDate', () => {
  it('returns the day of the year', () => {
    expect(parseGameDate('1/1')).toBe(1);
    expect(parseGameDate('2/1')).toBe(32);
    expect(parseGameDate(' 12/31 ')).toBe(365);
    expect(parseGameDate('03/05')).toBe(64);
  });

  it('rejects invalid dates', () => {
    for (const text of [
      null,
      undefined,
      '',
      '2/29',
      '13/1',
      '0/5',
      '4/0',
      '4/31',
      '4-10',
      '4/10/2025',
    ]) {
      expect(parseGameDate(text)).toBeNull();
    }
  });
});

describe('getChapterDeadlines', () => {
  it('sorts the route deadlines by chapter and counts days left', () => {
    const rows = getChapterDeadlines(fixture, 'r', '4/20');
    expect(rows.map((row) => row.deadline.chapter)).toEqual([1, 2, 3]);
    expect(rows.map((row) => row.daysLeft)).toEqual([-10, 11, 42]);
    expect(rows.map((row) => row.status)).toEqual(['past', 'current', 'upcoming']);
  });

  it('uses the chapter instead of the date when given', () => {
    const rows = getChapterDeadlines(fixture, 'r', null, 3);
    expect(rows.map((row) => row.status)).toEqual(['past', 'past', 'current']);
    expect(rows.every((row) => row.daysLeft === null)).toBe(true);
  });

  it('marks every deadline unknown without a date or chapter', () => {
    expect(getChapterDeadlines(fixture, 'r', 'bad').map((row) => row.status)).toEqual([
      'unknown',
      'unknown',
      'unknown',
    ]);
  });

  it("attaches the chapter's Part I missables for the route and 'all'", () => {
    const chapter2 = getChapterDeadlines(fixture, 'r', null)[1];
    expect(chapter2.missables.map((m) => m.route)).toEqual(['r', 'all']);
  });

  it('works on real data', () => {
    const route = data.routes[0].id;
    const rows = getChapterDeadlines(data, route, '1/1');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((row) => row.status === 'current').length).toBeLessThanOrEqual(1);
    for (const row of rows) {
      expect(row.deadline.route).toBe(route);
      if (row.deadline.date == null) expect(row.status).toBe('unknown');
    }
  });
});

describe('getRouteMissables', () => {
  it('filters by route and part, sorting by part then chapter with missing chapters last', () => {
    const extra = {
      ...fixture,
      missables: [...fixture.missables, missable('r', 1, null), missable('r', 1, 1)],
    } as GameData;
    const all = getRouteMissables(extra, 'r');
    expect(all.map((m) => [m.part, m.chapter])).toEqual([
      [1, 1],
      [1, 2],
      [1, 2],
      [1, null],
      [2, 2],
    ]);
    expect(getRouteMissables(extra, 'r', 2)).toHaveLength(1);
  });

  it('includes route "all" in the real data', () => {
    const route = data.routes[0].id;
    const rows = getRouteMissables(data, route);
    expect(rows.every((m) => m.route === route || m.route === 'all')).toBe(true);
  });
});

describe('getPreDeadlineChecklist', () => {
  it('adds the Creek item only on the Dietrich and Leda routes', () => {
    const ids = (route: string) => getPreDeadlineChecklist(data, route).map((item) => item.id);
    expect(ids('dietrich')).toContain('creek');
    expect(ids('leda')).toContain('creek');
    expect(ids('cai')).not.toContain('creek');
    expect(ids('cai').slice(0, 4)).toEqual(['equip', 'certify', 'arts', 'loadouts']);
    expect(ids('unknown-route')).not.toContain('paralogues');
  });

  it('lists route paralogues when there are any', () => {
    const route = data.routes.find((r) => r.paralogues.length);
    if (!route) return;
    const item = getPreDeadlineChecklist(data, route.id).find((i) => i.id === 'paralogues');
    expect(item?.text).toBe(`Paralogues on this route: ${route.paralogues.join(', ')}`);
  });
});

describe('isNearEndOfPartOne', () => {
  it('is true from the second-to-last Part I chapter', () => {
    expect(isNearEndOfPartOne({ part: 1, chapter: 11 })).toBe(true);
    expect(isNearEndOfPartOne({ part: 1, chapter: 10 })).toBe(false);
    expect(isNearEndOfPartOne({ part: 2, chapter: 12 })).toBe(false);
    expect(isNearEndOfPartOne({ part: 1, chapter: 7 }, 8)).toBe(true);
    expect(isNearEndOfPartOne(undefined)).toBe(false);
  });
});
