/** Pieces shared by the class list, the class detail page and the class tier list. */
import { capitalize } from '../../lib/format';
import { SKILL_LABELS } from '../../lib/labels';
import type { GameClass } from '../../data/types';

/** Dot colour for each class group. */
const GROUP_COLORS: Record<string, string> = {
  red: '#b4383f',
  yellow: '#b8892b',
  green: '#4d7a45',
  blue: '#3a58a8',
  purple: '#7a4c9a',
};

interface ClassGroupDotProps {
  group: string | null;
}

/** A small coloured dot showing a class's group; renders nothing for classes without one. */
export function ClassGroupDot({ group }: ClassGroupDotProps) {
  return group ? (
    <span
      title={`${capitalize(group)} group`}
      className="inline-block h-2.5 w-2.5 rounded-full align-middle"
      style={{
        background: GROUP_COLORS[group] ?? 'var(--slate)',
      }}
    />
  ) : null;
}

/** Describes the skill ranks a class's certification exam requires, e.g. "Swords C, one of Axes D / Bows D". */
export function formatExamSkillRequirements(gameClass: GameClass): string {
  if (!gameClass.exam) return '—';
  const { allOf, anyOf } = gameClass.exam.skillReqs;
  const required = Object.entries(allOf).map(
    ([skill, rank]) => `${SKILL_LABELS[skill] ?? skill} ${rank}`,
  );
  const alternatives = Object.entries(anyOf).map(
    ([skill, rank]) => `${SKILL_LABELS[skill] ?? skill} ${rank}`,
  );
  const parts = [
    ...required,
    alternatives.length ? `one of ${alternatives.join(' / ')}` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : 'No skill requirement';
}
