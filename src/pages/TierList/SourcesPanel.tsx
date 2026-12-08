/** The Sources section: the paste importer and an on/off toggle for every tier source. */
import { Badge, Section } from '../../components/ui';
import { capitalize, classNames, formatSourceUrl } from '../../lib/format';
import { useApp } from '../../state/AppProvider';
import { PasteTierList } from './PasteTierList';
import type { TierKind } from './TierBoard';

/** Lists the tier sources that feed this kind of ranking (or its best-class votes) with toggles. */
export function SourcesPanel({ kind }: { kind: TierKind }) {
  const { full, user, update } = useApp();
  const sources = full.tierSources.filter(
    (source) => source.kind === kind || source.bestClassVotes.length,
  );
  return (
    <Section
      title="Sources"
      aside={<span>Untick a source to leave it out; everything recomputes.</span>}
    >
      <PasteTierList kind={kind} />
      <ul className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-3">
        {sources.map((source) => {
          const enabled = user.sourceToggles[source.id] ?? source.enabled;
          const isCustom = source.id.startsWith('mine-');
          return (
            <li
              className={classNames(
                'rounded-md border border-thread bg-cloth px-3 py-2 text-sm',
                !enabled && 'opacity-60',
              )}
              key={source.id}
            >
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(event) =>
                    update((current) => ({
                      ...current,
                      sourceToggles: {
                        ...current.sourceToggles,
                        [source.id]: event.target.checked,
                      },
                    }))
                  }
                  className="mt-1"
                />
                <span className="min-w-0">
                  <span className="font-medium text-ink">{source.site}</span>{' '}
                  <span className="text-ink-faint">{source.date ?? 'undated'}</span>{' '}
                  <Badge tone={source.weight >= 1 ? 'moss' : 'warn'}>
                    {'weight '}
                    {source.weight}
                  </Badge>
                  {source.kind !== kind && <Badge>best-class votes only</Badge>}
                  {source.focus === 'magic' && (
                    <Badge
                      tone="woad"
                      title="Rates spell lists only, so it adjusts magic classes' fit instead of this ranking"
                    >
                      spell lists only
                    </Badge>
                  )}
                  {isCustom && <Badge tone="woad">Added by you</Badge>}
                  <span className="block text-ink-soft">
                    {source.entries.length}
                    {' ranked'}
                    {source.bestClassVotes.length
                      ? `, ${source.bestClassVotes.length} best-class votes`
                      : ''}
                    {source.difficulty ? `, ${capitalize(source.difficulty)}` : ''}
                    {source.phase
                      ? `, ${source.phase === 'part1-2' ? 'Parts I–II' : 'Part III'}`
                      : ''}
                  </span>
                  {source.notes && (
                    <span className="block text-xs text-ink-faint">{source.notes}</span>
                  )}
                  {source.url && (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-xs text-woad underline"
                    >
                      {formatSourceUrl(source.url)}
                    </a>
                  )}
                  {isCustom && (
                    <button
                      type="button"
                      className="mt-1 text-xs text-madder underline"
                      onClick={() =>
                        update((current) => ({
                          ...current,
                          customSources: current.customSources.filter(
                            (custom) => custom.id !== source.id,
                          ),
                        }))
                      }
                    >
                      Remove this list
                    </button>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
