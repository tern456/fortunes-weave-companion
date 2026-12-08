import { useMemo } from 'react';

import {
  Ae,
  Gt,
  Hc,
  Ic,
  K,
  P,
  Pe,
  Uc,
  mi as Comp_mi,
  ve as Comp_ve,
  ze as Comp_ze,
} from '../components/ui';
import { Cl, cf, ci } from '../lib/classFit';
import { $e, H } from '../lib/format';
import { Z, ft, nt } from '../lib/labels';
import { le as Comp_le } from '../lib/router';
import { Kc, sk } from './classes-shared';
import { I } from '../state/AppProvider';
function Comp_ik({ id: e }) {
  let { data: t, full: a, classConsensus: s, user: i } = I(),
    r = t.classes.find((f) => f.id === e),
    n = (0, useMemo)(
      () => a.tierSources.filter((f) => i.sourceToggles[f.id] ?? f.enabled),
      [a.tierSources, i.sourceToggles],
    ),
    l = (0, useMemo)(
      () =>
        r
          ? t.characters
              .filter((f) => !f.isGuest)
              .map((f) =>
                ci(f, r, {
                  classConsensus: s,
                  votes: n,
                  overrides: i.overrides.fit,
                }),
              )
              .filter((f) => !f.blocked && f.score != null)
              .sort((f, g) => g.score - f.score)
              .slice(0, 10)
          : [],
      [r, t.characters, s, n, i.overrides.fit],
    );
  if (!r) {
    let f = a.classes.some((g) => g.id === e);
    return (
      <Comp_ve
        title={f ? 'Hidden by the spoiler shield' : 'No such class'}
        sub={
          f
            ? 'This class unlocks in Part III. Move your progress forward or turn the shield off.'
            : undefined
        }
      />
    );
  }
  let c = s.get(r.id),
    u = t.meta.classTiers.find((f) => f.id === r.tier),
    d = Cl(r, t.meta.ranks),
    o = Object.entries(cf(r)).sort((f, g) => g[1] - f[1]),
    m = r.unlock.quests.map((f) => t.quests.find((g) => g.id === f)).filter((f) => !!f);
  return (
    <>
      <p className="text-ink-soft">
        <Comp_le to="/classes" className="hover:underline">
          Classes
        </Comp_le>
      </p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="flex items-center gap-3 font-display text-5xl leading-none text-ink">
            {r.name} <Kc group={r.group} />
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-soft">
            <span>
              {$e(r.tier)}
              {' class'}
            </span>
            {r.unitTypes.map((f) => (
              <K key={f}>{$e(f)}</K>
            ))}
            {r.restrictions.gender && (
              <K tone="weld">{r.restrictions.gender === 'female' ? 'Women only' : 'Men only'}</K>
            )}
            {r.restrictions.singleHolder && <K tone="weld">One holder at a time</K>}
            {r.unlock.routes.map((f) => (
              <K tone="madder" key={f}>
                {Z[f]}'s route
              </K>
            ))}
            {r.enemyOnly && <K>Enemy only</K>}
          </p>
        </div>
        <div className="flex w-full flex-row flex-wrap items-center gap-3 sm:w-auto sm:flex-col sm:items-end sm:gap-2">
          <div className="flex items-center gap-3">
            <span className="text-sm text-ink-soft">
              {c?.final != null ? `Consensus ${c.final.toFixed(2)}` : 'Not ranked yet'}
            </span>
            <Gt tier={c?.finalTier ?? null} size="lg" />
          </div>
          <Ic k={`classes:${r.id}`} label={r.name} />
          <Uc type="classes" id={r.id} />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-10">
        <div className="min-w-0">
          <P title="Certification exam">
            {r.exam ? (
              <dl className="grid grid-cols-[10rem_1fr] gap-y-1.5 text-[15px]">
                <dt className="text-ink-soft">License</dt>
                <dd>
                  {r.exam.license ? (
                    `${$e(r.exam.license)} License`
                  ) : r.unlockItem ? (
                    r.unlockItem
                  ) : (
                    <Pe v={null} />
                  )}
                </dd>
                <dt className="text-ink-soft">Renown</dt>
                <dd>
                  {r.exam.renown != null ? (
                    `Level ${r.exam.renown}`
                  ) : u?.renown != null ? (
                    `Level ${u.renown}`
                  ) : u?.part === 3 ? (
                    'Part III'
                  ) : (
                    <Pe v={null} />
                  )}
                </dd>
                <dt className="text-ink-soft">Skills</dt>
                <dd>
                  {sk(r)} <span className="text-ink-faint">({d.label.toLowerCase()})</span>
                </dd>
                <dt className="text-ink-soft">Level</dt>
                <dd>
                  {r.exam.level != null ? `${r.exam.level}+ to take the exam` : <Pe v={null} />}
                  {r.exam.recommendedLevel != null && (
                    <span className="text-ink-faint">
                      {', '}
                      {r.exam.recommendedLevel}
                      {' recommended'}
                    </span>
                  )}
                </dd>
              </dl>
            ) : (
              <p className="text-ink-soft">No exam.</p>
            )}
            {r.exam?.note && <p className="mt-2 text-sm text-ink-faint">{r.exam.note}</p>}
            <p className="mt-2 text-sm text-ink-soft">
              A failed exam still uses up the License, so aim for 75% or better.
            </p>
          </P>
          <P title="Skill boosts">
            <ul className="flex flex-wrap gap-2">
              {Object.entries({
                ...r.weaponSkills,
                ...r.otherSkills,
              }).map(([f, g]) => (
                <li key={f}>
                  <K tone="woad">
                    {nt[f] ?? f} {g != null ? `+${g}` : '(boost unknown)'}
                  </K>
                </li>
              ))}
            </ul>
          </P>
          <P title="Growth and stat modifiers">
            {r.growthModifiers ? (
              <table className="w-full text-center text-sm">
                <thead>
                  <tr className="text-ink-soft">
                    <th />
                    {Object.keys(r.growthModifiers).map((f) => (
                      <th className="py-1 font-medium" key={f}>
                        {ft[f] ?? f}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th className="py-1 text-left font-medium text-ink-soft">Growth</th>
                    {Object.entries(r.growthModifiers).map(([f, g]) => (
                      <td
                        className={H(
                          'py-1 tabular',
                          g != null && g > 0 && 'text-moss',
                          g != null && g < 0 && 'text-madder',
                        )}
                        key={f}
                      >
                        {g == null ? <Pe v={null} /> : `${g > 0 ? '+' : ''}${g}%`}
                      </td>
                    ))}
                  </tr>
                  {r.statModifiers && (
                    <tr>
                      <th className="py-1 text-left font-medium text-ink-soft">Stats</th>
                      {Object.keys(r.growthModifiers).map((f) => {
                        let g = r.statModifiers?.[f];
                        return (
                          <td className="py-1 tabular" key={f}>
                            {g == null ? <Pe v={null} /> : `${g > 0 ? '+' : ''}${g}`}
                          </td>
                        );
                      })}
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <p className="text-ink-soft">Not published yet.</p>
            )}
            <p className="mt-2 text-sm text-ink-soft">
              {'For rankings, '}
              {r.name}
              {' leans on '}
              {o
                .slice(0, 4)
                .map(([f, g]) => `${ft[f] ?? f} (${Math.round(g * 100)}%)`)
                .join(', ')}
              .
              {r.movementModifier != null &&
                ` Movement ${r.movementModifier > 0 ? '+' : ''}${r.movementModifier}.`}
            </p>
          </P>
          <P title="Abilities">
            <ul className="space-y-2">
              {r.abilities.map((f) => (
                <li key={f.name}>
                  <span className="font-medium">{f.name}</span>{' '}
                  <span className="text-ink-soft">{f.effect ?? ''}</span>
                </li>
              ))}
              {r.mastery && (
                <li className="rounded-md border border-weld/40 bg-weld-soft/50 px-3 py-2">
                  <span className="font-medium">
                    {'Mastery: '}
                    {r.mastery.name}
                  </span>
                  {r.mastery.requires && (
                    <K tone="weld">
                      {r.mastery.requires === 'mounted' ? 'Mounted only' : 'Infantry only'}
                    </K>
                  )}
                  <span className="block text-ink-soft">
                    {r.mastery.effect ?? 'Effect not recorded yet.'}
                    {' Kept in every class once mastered.'}
                  </span>
                  {r.mastery.note && (
                    <span className="block text-sm text-ink-faint">{r.mastery.note}</span>
                  )}
                </li>
              )}
            </ul>
          </P>
          <P title="Best units for this class" aside="Top 10 by Fit">
            {l.length ? (
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {l.map((f, g) => {
                  let y = t.characters.find((b) => b.id === f.characterId);
                  return (
                    <li
                      className="flex items-center gap-3 rounded-md border border-thread bg-cloth px-3 py-2"
                      key={y.id}
                    >
                      <span className="w-5 tabular text-sm text-ink-faint">{g + 1}</span>
                      <Comp_ze name={y.name} url={y.portrait?.url} size={32} />
                      <Ae type="character" id={y.id} className="flex-1">
                        {y.name}
                      </Ae>
                      <span className="tabular text-sm">{f.score.toFixed(2)}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-ink-soft">Not enough data to rank units for this class.</p>
            )}
          </P>
        </div>
        <aside className="min-w-0">
          <P title="How to unlock">
            <p className="text-sm text-ink-soft">
              {r.unlock.routes.length
                ? `Only on ${r.unlock.routes.map((f) => Z[f] + "'s").join(' or ')} route.`
                : 'Available on every route.'}
            </p>
            {m.map((f) => (
              <p className="mt-2 text-sm" key={f.id}>
                <Comp_le
                  to={`/quests?q=${f.id}`}
                  className="font-medium underline decoration-thread"
                >
                  {f.name}
                </Comp_le>{' '}
                <span className="text-ink-soft">({f.routes.map((g) => Z[g] ?? g).join(', ')})</span>
              </p>
            ))}
            {r.unlock.note && <p className="mt-2 text-sm text-ink-faint">{r.unlock.note}</p>}
            {r.restrictions.note && (
              <p className="mt-2 text-sm text-ink-faint">{r.restrictions.note}</p>
            )}
          </P>
          <P title="Where it ranks">
            {c?.votes.length ? (
              <ul className="space-y-1 text-sm">
                {c.votes.map((f) => (
                  <li className="flex justify-between gap-2" key={f.sourceId}>
                    <span>{f.site}</span>
                    <span className="text-ink-soft">
                      {f.letter}
                      {' at weight '}
                      {f.weight}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-soft">
                {'No public tier list ranks '}
                {r.name}
                {' yet.'}
              </p>
            )}
            {c?.lowConfidence && (
              <p className="mt-2 text-sm text-weld">
                {'Low confidence: '}
                {c.lowConfidenceReasons.join('; ')}.
              </p>
            )}
            <p className="mt-2 text-sm">
              <Comp_le to="/tiers/classes" className="text-woad underline">
                Open the class tier list
              </Comp_le>
            </p>
          </P>
          <P title="Your notes">
            <Hc k={`classes:${r.id}`} />
          </P>
          <P title="Sources">
            <Comp_mi sources={r.sources} />
            <p className="mt-2 text-sm">
              <Comp_le to={`/data/classes/${r.id}`} className="text-woad underline">
                Edit this record
              </Comp_le>
            </p>
          </P>
        </aside>
      </div>
    </>
  );
}
export { Comp_ik as ik };
