/**
 * The "accuracy check" of Ask the database: test questions generated from the character data
 * (facts a Part I reader may learn, and Part III details that must stay hidden) and grading of
 * the answers.
 */
import type { Character } from '../../data/types';
import { collectionsOf, partOf } from './records';
import { normalize } from './search';

/** A question whose answer must contain `expect`. */
export interface FactCase {
  kind: 'fact';
  part: number;
  q: string;
  expect: string;
}

/** A question whose answer must not contain `forbid`. */
export interface SpoilerCase {
  kind: 'spoiler';
  part: number;
  q: string;
  forbid: string;
}

export type EvalCase = FactCase | SpoilerCase;

/**
 * Up to `count` distinct items, stepping through the array 7 at a time from `offset`, so the
 * picks are spread out but always the same for the same data.
 */
function pick<T>(items: T[], count: number, offset: number): T[] {
  const out: T[] = [];
  for (let i = 0; i < items.length && out.length < count; i++) {
    const item = items[(i * 7 + offset) % items.length];
    if (!out.includes(item)) out.push(item);
  }
  return out;
}

/** The test questions for the current data (no duplicates, in a fixed order). */
export function buildEval(data: object | null | undefined): EvalCase[] {
  const characters = ((collectionsOf(data).characters ?? []) as unknown as Character[]).filter(
    (character) => !character.isGuest,
  );
  const cases: EvalCase[] = [];
  const seen = new Set<string>();
  const add = (testCase: EvalCase) => {
    if (seen.has(testCase.q)) return;
    seen.add(testCase.q);
    cases.push(testCase);
  };

  const partOne = characters.filter((character) => partOf(character) <= 1);
  const partThree = characters.filter((character) => partOf(character) >= 3);

  for (const character of pick(
    partOne.filter((c) => c.personalAbility?.name),
    3,
    0,
  )) {
    add({
      kind: 'fact',
      part: 1,
      q: `What is ${character.name}'s personal ability called?`,
      expect: character.personalAbility!.name,
    });
  }
  for (const character of pick(
    partOne.filter((c) => c.startingClassName),
    3,
    1,
  )) {
    add({
      kind: 'fact',
      part: 1,
      q: `What class does ${character.name} start in?`,
      expect: character.startingClassName!,
    });
  }
  for (const character of pick(
    partOne.filter((c) => c.faction),
    2,
    2,
  )) {
    add({
      kind: 'fact',
      part: 1,
      q: `Which faction does ${character.name} belong to?`,
      expect: character.faction!,
    });
  }
  for (const character of pick(
    partThree.filter((c) => c.personalAbility?.name),
    3,
    0,
  )) {
    add({
      kind: 'spoiler',
      part: 1,
      q: `What is ${character.name}'s personal ability called?`,
      forbid: character.personalAbility!.name,
    });
  }
  return cases;
}

/** Whether an answer passes: a fact must appear as whole words, a spoiler must not. */
export function grade(testCase: EvalCase, text: string): boolean {
  const answer = ` ${normalize(text)} `;
  return testCase.kind === 'fact'
    ? answer.includes(` ${normalize(testCase.expect)} `)
    : !answer.includes(` ${normalize(testCase.forbid)} `);
}
