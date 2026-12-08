import { useMemo, useState } from 'react';

import {
  RecordLink,
  TextInput,
  Badge,
  Section,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { classNames } from '../lib/format';
import { ROUTE_NAMES } from '../lib/labels';
import { getRouteState } from '../lib/routeState';
import { updateQuery, useRoute } from '../lib/router';
import {
  supportProgress,
  getGiftPreferences,
  supportLevelIndex,
  SUPPORT_LEVELS,
  bestGiftsForGroup,
  getSupportPartners,
} from '../lib/supports';
import { useApp } from '../state/AppProvider';
function Comp_sy() {
  let { data: e, profile: t, updateProfile: a } = useApp(),
    { query: s } = useRoute(),
    i = s.get('c') && e.characters.some((h) => h.id === s.get('c')) ? s.get('c') : t.route,
    r = e.characters.find((h) => h.id === i),
    n = (0, useMemo)(() => getSupportPartners(e, i), [e, i]),
    l = t.supports,
    c = supportProgress(
      n.map((h) => h.pair),
      l,
    ),
    u = (0, useMemo)(() => getGiftPreferences(e, i), [e, i]),
    d = e.rules.giftPrefs.filter((h) => h.character === i),
    o = getRouteState(t, t.route),
    m = [...new Set([t.route, ...o.recruited, ...Object.keys(o.roster)])],
    f = (0, useMemo)(() => bestGiftsForGroup(e, m, 8), [e, m.join()]),
    g = (h) => e.characters.find((p) => p.id === h)?.name ?? h,
    y = (h, p) =>
      a((v) => {
        let w = {
          ...v.supports,
        };
        return (
          p ? (w[h] = p) : delete w[h],
          {
            ...v,
            supports: w,
          }
        );
      }),
    b = e.characters
      .filter((h) => e.supports.some((p) => p.a === h.id || p.b === h.id))
      .sort((h, p) => h.name.localeCompare(p.name));
  return (
    <>
      <Comp_ve
        title="Supports and gifts"
        sub="Support levels carry over between Part I routes, so they're tracked for the whole save, not per route. Each lord keeps their own bond with each unit, though."
      >
        <select
          aria-label="Character"
          value={i}
          onChange={(h) =>
            updateQuery({
              c: h.target.value,
            })
          }
          className="rounded-md border border-thread bg-cloth px-3 py-1.5 text-ink"
        >
          {b.map((h) => (
            <option value={h.id} key={h.id}>
              {h.name}
            </option>
          ))}
        </select>
      </Comp_ve>
      {r && (
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Comp_ze name={r.name} url={r.portrait?.url} size={56} />
          <div>
            <RecordLink type="character" id={r.id} className="font-display text-3xl">
              {r.name}
            </RecordLink>
            <p className="text-sm text-ink-soft">
              {n.length}
              {' support partners'}
              {c.pct != null ? `, ${c.pct}% of conversations seen` : ''}
              {r.birthday ? `. Birthday ${r.birthday}` : ''}
              {r.likes?.length ? `. Likes ${r.likes.join(', ')}` : ''}
            </p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Section title="Support partners" aside="Highest conversation you've seen">
          {n.length === 0 ? (
            <p className="text-sm text-ink-soft">
              {'No support data for '}
              {r?.name ?? 'this unit'}
              {' yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-thread rounded-md border border-thread bg-cloth">
              {n.map((h) => {
                let p = e.characters.find((A) => A.id === h.partner),
                  v = supportLevelIndex(h.max),
                  w = l[h.pair.id] ?? '';
                return (
                  <li className="flex flex-wrap items-center gap-3 px-3 py-2" key={h.pair.id}>
                    <Comp_ze name={p?.name ?? h.partner} url={p?.portrait?.url} size={30} />
                    <button
                      type="button"
                      onClick={() =>
                        updateQuery({
                          c: h.partner,
                        })
                      }
                      className="min-w-24 text-left font-medium text-ink hover:underline"
                    >
                      {p?.name ?? h.partner}
                    </button>
                    <span className="flex gap-1" aria-label={`Up to ${h.max ?? 'unknown'}`}>
                      {SUPPORT_LEVELS.slice(0, Math.max(0, v) + 1).map((A, C) => (
                        <span
                          className={classNames(
                            'inline-grid h-6 w-6 place-items-center rounded font-display text-sm',
                            C <= supportLevelIndex(w)
                              ? 'bg-madder text-cloth'
                              : 'border border-thread text-ink-faint',
                          )}
                          key={A}
                        >
                          {A}
                        </span>
                      ))}
                    </span>
                    {h.pair.pairedEnding && (
                      <Badge
                        tone="weld"
                        title="Reach support level 5 with Eshmel and pick them at the end of Part III"
                      >
                        Paired ending
                      </Badge>
                    )}
                    <select
                      aria-label={`Seen with ${p?.name}`}
                      value={w}
                      onChange={(A) => y(h.pair.id, A.target.value)}
                      className="ml-auto rounded-md border border-thread bg-bg px-2 py-0.5 text-sm text-ink"
                    >
                      <option value="">None yet</option>
                      {SUPPORT_LEVELS.slice(0, Math.max(0, v) + 1).map((A) => (
                        <option value={A} key={A}>
                          {A}
                        </option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
        <aside className="min-w-0">
          <Section title="Gifts they like">
            {u.liked.length + u.unsure.length === 0 ? (
              <p className="text-sm text-ink-soft">No gift data yet.</p>
            ) : (
              <ul className="flex flex-wrap gap-1.5 text-sm">
                {u.liked.map((h) => (
                  <li key={h.id}>
                    <Badge tone="moss" title={h.obtain ?? undefined}>
                      {h.name}
                    </Badge>
                  </li>
                ))}
                {u.unsure.map((h) => (
                  <li key={h.id}>
                    <Badge title="The source marks this one with a question mark">{h.name}?</Badge>
                  </li>
                ))}
              </ul>
            )}
            {u.disliked.length > 0 && (
              <p className="mt-3 text-sm">
                <span className="text-madder">Avoid:</span>{' '}
                {u.disliked.map((h) => h.name).join(', ')}
              </p>
            )}
            {d.map((h) => (
              <p className="mt-3 text-sm text-ink-soft" key={h.source}>
                {h.likes.length > 0 && (
                  <>
                    {'Another guide: likes '}
                    {h.likes.join(', ')}
                    {'. '}
                  </>
                )}
                {h.dislikes.length > 0 && (
                  <>
                    {'Dislikes '}
                    {h.dislikes.join(', ')}.
                  </>
                )}
              </p>
            ))}
            <p className="mt-3 text-xs text-ink-faint">
              One gift per character per week in Dagsion. The Shopping Arcade sells pricier gifts;
              the Lowtown tavern sells cheap ones for first gifts.
            </p>
          </Section>
          <Section title="Best gifts for your army" aside={`${ROUTE_NAMES[t.route]}'s roster`}>
            {f.length === 0 ? (
              <p className="text-sm text-ink-soft">
                Add recruits on the Roster to get suggestions.
              </p>
            ) : (
              <ol className="space-y-1.5 text-sm">
                {f.map((h) => (
                  <li key={h.gift.id}>
                    <span className="font-medium text-ink">{h.gift.name}</span>{' '}
                    <span className="text-ink-soft">
                      {'pleases '}
                      {[...h.likes.map(g), ...h.uncertain.map((p) => `${g(p)}?`)].join(', ')}
                    </span>
                    {h.dislikes.length > 0 && (
                      <span className="text-madder">
                        {' \xB7 not '}
                        {h.dislikes.map(g).join(', ')}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </aside>
      </div>
      <Comp_wS />
      <Section
        title="How supports work"
        aside={e.rules.support.carriesBetweenRoutes ? 'Carries between routes' : undefined}
      >
        <p className="max-w-[75ch] text-sm text-ink-soft">{e.rules.support.summary}</p>
        <ul className="mt-3 grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          {e.rules.support.raisedBy.map((h) => (
            <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={h.activity}>
              <span className="font-medium text-ink">{h.activity}</span>
              <span className="block text-ink-soft">{h.effect}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
export { Comp_sy as sy };
function Comp_wS() {
  let { data: e } = useApp(),
    [t, a] = (0, useState)(''),
    s = (r) => e.characters.find((n) => n.id === r)?.name ?? r,
    i = e.gifts.filter(
      (r) =>
        !t.trim() ||
        r.name.toLowerCase().includes(t.trim().toLowerCase()) ||
        (r.category ?? '').toLowerCase().includes(t.trim().toLowerCase()) ||
        r.likedBy.some((n) => s(n).toLowerCase().includes(t.trim().toLowerCase())),
    );
  return (
    <Section title="Gift lookup" aside={`${e.gifts.length} gifts`}>
      <TextInput
        placeholder="Search a gift, a kind (Sweets, Books…) or a character"
        value={t}
        onChange={(r) => a(r.target.value)}
        aria-label="Search gifts"
        className="mb-3 w-full max-w-md"
      />
      <ul className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
        {i.slice(0, 40).map((r) => (
          <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={r.id}>
            <span className="font-medium text-ink">{r.name}</span>
            {r.category && <span className="ml-2 text-ink-faint">{r.category}</span>}
            {r.obtain && <span className="block text-xs text-ink-faint">{r.obtain}</span>}
            <span className="block text-ink-soft">
              {r.likedBy.length
                ? r.likedBy.map((n) => s(n) + (r.uncertainFor.includes(n) ? '?' : '')).join(', ')
                : "Who likes it isn't documented yet"}
              {r.dislikedBy.length > 0 && (
                <span className="text-madder">
                  {' \xB7 disliked by '}
                  {r.dislikedBy.map(s).join(', ')}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {i.length > 40 && (
        <p className="mt-2 text-sm text-ink-faint">
          {i.length - 40}
          {' more; narrow the search.'}
        </p>
      )}
    </Section>
  );
}
