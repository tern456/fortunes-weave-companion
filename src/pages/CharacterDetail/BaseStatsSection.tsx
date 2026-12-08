/** Base stats of a character when they join, and as a guest where that differs. */
import type { Character, StatBlock } from '../../data/types';
import { Section, Value } from '../../components/ui';
import { useApp } from '../../state/AppProvider';

/** One row of stats under the stat abbreviations, with bonuses shown as a green "+n". */
function StatTable({ stats, bonuses }: { stats: StatBlock; bonuses?: StatBlock }) {
  const { data } = useApp();
  return (
    <table className="w-full text-center text-sm">
      <thead>
        <tr className="text-ink-soft">
          {data.meta.stats.map((stat) => (
            <th className="py-1 font-medium" title={stat.note} key={stat.id}>
              {stat.short ?? stat.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr className="text-lg">
          {data.meta.stats.map((stat) => {
            const bonus = bonuses?.[stat.id];
            return (
              <td className="py-1" key={stat.id}>
                <Value v={stats[stat.id] ?? null} />
                {bonus ? <span className="text-sm text-moss">+{bonus}</span> : null}
              </td>
            );
          })}
        </tr>
      </tbody>
    </table>
  );
}

/** The character's published base stats, with the level and class they were recorded at. */
export function BaseStatsSection({ character }: { character: Character }) {
  const recordedAt: { level: number; class?: string } | null =
    character.baseStatsAt ??
    (character.startingLevel != null
      ? {
          level: character.startingLevel,
          class: character.startingClassName ?? undefined,
        }
      : null);
  const guestStats = character.guestStats;
  return (
    <Section
      title="Base stats"
      aside={
        character.baseStats && recordedAt
          ? `When they join${recordedAt.level != null ? `, Lv ${recordedAt.level}` : ''}${recordedAt.class ? ` ${recordedAt.class}` : ''}`
          : undefined
      }
    >
      {character.baseStats ? (
        <StatTable stats={character.baseStats} bonuses={character.baseStatBonuses ?? undefined} />
      ) : (
        <p className="text-ink-soft">
          {guestStats?.stats
            ? "Their stats when they join aren't published yet."
            : 'Not published yet.'}
          {' Read them off the status screen and add them on the Roster or in the data editor.'}
        </p>
      )}
      {guestStats?.stats && (
        <div className="mt-3">
          <p className="mb-1 text-sm text-ink-soft">{guestStats.note ?? 'As a guest'}</p>
          <StatTable stats={guestStats.stats} bonuses={guestStats.bonuses} />
        </div>
      )}
    </Section>
  );
}
