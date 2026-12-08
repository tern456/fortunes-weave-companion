import { useMemo } from 'react';

import {
  RecordLink,
  TierBadge,
  SelectField,
  Value,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { rankClassesForCharacter, GROWTH_STATS } from '../lib/classFit';
import { classNames } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS } from '../lib/labels';
import { updateQuery, useRoute } from '../lib/router';
import { useApp } from '../state/AppProvider';
function Comp_rk() {
  let { data: e, characterConsensus: t, classConsensus: a, full: s, user: i } = useApp(),
    { query: r } = useRoute(),
    n = (r.get('ids') ?? '').split(',').filter(Boolean).slice(0, 3),
    l = n.map((g) => e.characters.find((y) => y.id === g)).filter((g) => !!g),
    c = (0, useMemo)(
      () => s.tierSources.filter((g) => i.sourceToggles[g.id] ?? g.enabled),
      [s.tierSources, i.sourceToggles],
    ),
    u = (0, useMemo)(
      () =>
        new Map(
          l.map((g) => [
            g.id,
            rankClassesForCharacter(g, e.classes, {
              classConsensus: a,
              votes: c,
              overrides: i.overrides.fit,
            })
              .filter((y) => !y.blocked)
              .slice(0, 3),
          ]),
        ),
      [l, e.classes, a, c, i.overrides.fit],
    ),
    d = (g, y) => {
      let b = [...n];
      (y ? (b[g] = y) : b.splice(g, 1),
        updateQuery({
          ids: b.filter(Boolean).join(','),
        }));
    },
    o = (g) => Math.max(...g.map((y) => y ?? -1)),
    m = `10rem repeat(${Math.max(l.length, 1)}, minmax(0, 1fr))`,
    Comp_f = ({ label: g, cells: y }) => (
      <div
        className="grid items-center border-b border-thread/70 py-1.5"
        style={{
          gridTemplateColumns: m,
        }}
      >
        <span className="text-sm text-ink-soft">{g}</span>
        {y.map((b, h) => (
          <span className="px-2" key={h}>
            {b}
          </span>
        ))}
      </div>
    );
  return (
    <>
      <Comp_ve
        title="Compare"
        sub="Up to three units side by side. Higher growths in each row are marked."
      />
      <div className="mb-6 flex flex-wrap gap-4">
        {[0, 1, 2].map((g) => (
          <SelectField label={`Unit ${g + 1}`} value={n[g] ?? ''} onChange={(y) => d(g, y)} key={g}>
            <option value="">—</option>
            {e.characters
              .filter((y) => !y.isGuest)
              .map((y) => (
                <option value={y.id} key={y.id}>
                  {y.name}
                </option>
              ))}
          </SelectField>
        ))}
      </div>
      {l.length === 0 ? (
        <p className="text-ink-soft">Pick a unit above, or tick units on the Characters screen.</p>
      ) : (
        <div className="rounded-lg border border-thread bg-cloth px-4 py-2">
          <div
            className="grid items-end pb-3"
            style={{
              gridTemplateColumns: m,
            }}
          >
            <span />
            {l.map((g) => (
              <span className="flex items-center gap-3 px-2" key={g.id}>
                <Comp_ze name={g.name} url={g.portrait?.url} size={56} />
                <span>
                  <RecordLink
                    type="character"
                    id={g.id}
                    className="font-display text-2xl no-underline"
                  >
                    {g.name}
                  </RecordLink>
                  <span className="mt-1 flex items-center gap-2">
                    <TierBadge size="sm" tier={t.get(g.id)?.finalTier ?? null} />
                    <span className="text-sm text-ink-soft">{g.startingClassName ?? ''}</span>
                  </span>
                </span>
              </span>
            ))}
          </div>
          <Comp_f
            label="Routes"
            cells={l.map((g) => (
              <span className="text-sm">
                {g.routes.length
                  ? g.routes.map((y) => ROUTE_NAMES[y]).join(', ')
                  : (g.laterRecruitment?.text.split(' - ')[0] ?? '\u2013')}
              </span>
            ))}
          />
          <Comp_f
            label="Personal ability"
            cells={l.map((g) => (
              <span className="text-sm" title={g.personalAbility?.effect ?? ''}>
                {g.personalAbility?.name ?? '\u2013'}
                <span className="block text-ink-faint">{g.personalAbility?.effect}</span>
              </span>
            ))}
          />
          {GROWTH_STATS.map((g) => {
            let y = l.map((h) => h.growths?.[g] ?? null),
              b = o(y);
            return (
              <Comp_f
                label={`${STAT_LABELS[g]} growth`}
                cells={y.map((h) => (
                  <span
                    className={classNames(
                      'tabular',
                      h != null && h === b && l.length > 1 && 'font-semibold text-madder',
                    )}
                  >
                    <Value v={h} suffix={h != null ? '%' : ''} />
                  </span>
                ))}
                key={g}
              />
            );
          })}
          {e.meta.stats.map((g) => (
            <Comp_f
              label={`Base ${g.short ?? g.name}`}
              cells={l.map((y) => (
                <Value v={y.baseStats?.[g.id] ?? null} />
              ))}
              key={g.id}
            />
          ))}
          <Comp_f
            label="Best classes"
            cells={l.map((g) => (
              <span className="text-sm">
                {(u.get(g.id) ?? []).map((y, b) => (
                  <span className="block" key={y.classId}>
                    {b + 1}
                    {'. '}
                    <RecordLink type="class" id={y.classId}>
                      {e.classes.find((h) => h.id === y.classId)?.name}
                    </RecordLink>{' '}
                    <span className="text-ink-faint">{y.score?.toFixed(2)}</span>
                  </span>
                ))}
              </span>
            ))}
          />
          <Comp_f
            label="Likes"
            cells={l.map((g) => (
              <span className="text-sm text-ink-soft">{g.likes?.join(', ') ?? '\u2013'}</span>
            ))}
          />
        </div>
      )}
    </>
  );
}
export { Comp_rk as rk };
