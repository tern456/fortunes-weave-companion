import { useMemo } from 'react';

import { Ae, Gt, P, ze as Comp_ze } from '../components/ui';
import { Dc, Oa, Rc, Wc } from '../lib/calendar';
import { Cs, Ga } from '../lib/classFit';
import { Yc } from '../lib/coverage';
import { $e, H } from '../lib/format';
import { Z } from '../lib/labels';
import { Jc, pn } from '../lib/recruitment';
import { $c, As } from '../lib/routeState';
import { le as Comp_le } from '../lib/router';
import { _l } from '../lib/tiers';
import { Ea } from '../lib/userState';
import { I } from '../state/AppProvider';
function Comp_dk() {
  let {
      data: e,
      full: t,
      profile: a,
      user: s,
      classConsensus: i,
      characterConsensus: r,
      hidden: n,
    } = I(),
    l = a.route,
    c = a.progress[l],
    u = t.routes.find((_) => _.id === l),
    d =
      c?.part === 1
        ? u?.chapters.find((_) => _.n === c.chapter)?.name
        : c
          ? t.partRules.parts.find((_) => _.id === `part${c.part}`)?.chapters?.[c.chapter - 1]
          : null,
    o = (0, useMemo)(
      () =>
        e.characters
          .filter((_) => !_.isGuest && Cs(_, l) && r.get(_.id)?.final != null)
          .sort((_, E) => r.get(E.id).final - r.get(_.id).final)
          .slice(0, 8),
      [e.characters, l, r],
    ),
    m = (0, useMemo)(
      () =>
        e.classes
          .filter((_) => !_.enemyOnly && Ga(_, l) && i.get(_.id)?.final != null)
          .sort((_, E) => i.get(E.id).final - i.get(_.id).final)
          .slice(0, 8),
      [e.classes, l, i],
    ),
    f = s.favorites
      .map((_) => {
        let [E, M] = _.split(':'),
          O =
            E === 'characters'
              ? e.characters.find((j) => j.id === M)
              : e.classes.find((j) => j.id === M);
        return O
          ? {
              type: E === 'characters' ? 'character' : 'class',
              id: M,
              name: O.name,
            }
          : null;
      })
      .filter((_) => !!_),
    g = As(a, l),
    y = (0, useMemo)(
      () =>
        g.renown == null
          ? null
          : (Jc(e, l, g.renown, 12).find(
              (_) => _.exams.length || _.recruits.length || _.classes.length,
            ) ?? null),
      [e, l, g.renown],
    ),
    b = (0, useMemo)(
      () =>
        pn(e, l, g.renown, g.recruited).filter((_) => !_.recruited && !_.auto && _.renownOk).length,
      [e, l, g.renown, g.recruited],
    ),
    h = g.date && Oa(g.date) != null ? g.date : null,
    p = (0, useMemo)(
      () =>
        Rc(e, l, h, h ? null : c?.part === 1 ? c.chapter : null).find(
          (_) => _.status !== 'past' && _.deadline.date,
        ) ?? null,
      [e, l, h, c],
    ),
    v = Wc(c),
    w = Dc(e, l),
    A = w.filter((_) => !g.checklistDone.includes(_.id)).length,
    C = Yc(t),
    B = C.find((_) => _.label === 'Character growth rates'),
    L = C.find((_) => _.label === 'Verified in your game'),
    S =
      u?.routeLockedClasses.map((_) => e.classes.find((E) => E.id === _)).filter((_) => !!_) ?? [];
  return (
    <>
      <T2 />
      <header className="mb-10 border-b border-thread pb-8">
        <p className="text-ink-soft">{a.name}</p>
        <h1 className="mt-1 font-display text-6xl leading-[0.95] text-ink">{Z[l]}'s Path</h1>
        <p className="mt-3 text-lg text-ink-soft">
          {c
            ? `${c.part === 1 ? 'Part I' : c.part === 2 ? 'Part II: War' : 'Part III: Salvation'}, chapter ${c.chapter}${d ? `: ${d}` : ''}`
            : 'Not started'}
          {'. '}
          {$e(a.difficulty)}
          {', '}
          {a.mode === 'classic' ? 'Classic' : 'Casual'}.{' '}
          <Comp_le to="/profile" className="text-woad underline">
            Update progress
          </Comp_le>
        </p>
        {s.settings.spoilerMode === 'progress' && Object.keys(n).length > 0 && (
          <p className="mt-1 text-sm text-ink-faint">
            Later characters, classes and chapters are hidden until you get there.
          </p>
        )}
      </header>
      {v && (
        <Comp_le
          to={`/missables?route=${l}`}
          className="mb-8 block rounded-lg border border-madder bg-madder-soft/40 px-5 py-4 hover:bg-madder-soft/60"
        >
          <span className="font-display text-xl text-ink">Before you leave Part I</span>
          <span className="mt-1 block text-sm text-ink-soft">
            {A}
            {' of '}
            {w.length}
            {" checklist items left. The convoy doesn't carry over and Part II has no free time."}
          </span>
        </Comp_le>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 [&>section]:mt-0">
        <P
          title={`Strongest units on ${Z[l]}'s route`}
          aside={
            <Comp_le to={`/tiers/characters?route=${l}`} className="underline">
              Full list
            </Comp_le>
          }
        >
          <ol className="space-y-1.5">
            {o.map((_) => (
              <li className="flex items-center gap-3" key={_.id}>
                <Gt size="sm" tier={r.get(_.id).finalTier} />
                <Comp_ze name={_.name} url={_.portrait?.url} size={30} />
                <Ae type="character" id={_.id}>
                  {_.name}
                </Ae>
                <span className="ml-auto text-sm text-ink-faint">
                  {_.recruitment?.[l]?.auto
                    ? 'Joins automatically'
                    : _.recruitment?.[l]
                      ? `Support ${_.recruitment[l].supportLevel ?? '?'}, Renown ${_.recruitment[l].renown ?? '?'}`
                      : ''}
                </span>
              </li>
            ))}
          </ol>
        </P>
        <P
          title="Strongest classes you can reach"
          aside={
            <Comp_le to={`/tiers/classes?route=${l}`} className="underline">
              Full list
            </Comp_le>
          }
        >
          <ol className="space-y-1.5">
            {m.map((_) => (
              <li className="flex items-center gap-3" key={_.id}>
                <Gt size="sm" tier={i.get(_.id).finalTier} />
                <Ae type="class" id={_.id}>
                  {_.name}
                </Ae>
                <span className="text-sm text-ink-soft">{$e(_.tier)}</span>
                {_.unlock.routes.length > 0 && (
                  <span className="ml-auto text-sm text-madder">Route-locked</span>
                )}
              </li>
            ))}
          </ol>
          {S.length > 0 && (
            <p className="mt-3 text-sm text-ink-soft">
              {'Only on this route: '}
              {S.map((_) => _.name).join(', ')}.
            </p>
          )}
        </P>
      </div>
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-10 [&>section]:mt-0">
        <P
          title="Next deadline"
          aside={
            <Comp_le to={`/calendar?route=${l}`} className="underline">
              Calendar
            </Comp_le>
          }
        >
          {p ? (
            <>
              <p className="font-display text-4xl text-ink tabular">
                {p.deadline.date ?? '\u2013'}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                {'Chapter '}
                {p.deadline.chapter}
                {' battle'}
                {p.daysLeft != null ? `, ${p.daysLeft} days away` : ''}.{' '}
                {p.missables.length > 0 &&
                  `${p.missables.filter((_) => !g.missablesDone.includes(_.id)).length} missables open in this window.`}
              </p>
            </>
          ) : (
            <p className="text-sm text-ink-soft">No dated free time ahead on this route.</p>
          )}
        </P>
        <P
          title="Renown"
          aside={
            <Comp_le to={`/roster?route=${l}`} className="underline">
              Roster
            </Comp_le>
          }
        >
          <p className="font-display text-4xl text-ink tabular">{g.renown ?? '\u2013'}</p>
          {y ? (
            <p className="mt-1 text-sm text-ink-soft">
              {'Level '}
              {y.level}
              {' brings '}
              {[
                y.exams.length && `${y.exams.join(' and ')} exams`,
                y.recruits.length &&
                  `${y.recruits.length} recruit${y.recruits.length > 1 ? 's' : ''}`,
                y.classes.length && `${y.classes.length} classes`,
              ]
                .filter(Boolean)
                .join(', ')}
              .
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-soft">
              {g.renown == null
                ? "Set your Renown on the roster page to see what's next."
                : 'Nothing more to unlock from Renown on this route.'}
            </p>
          )}
          <p className="mt-2 text-sm text-ink-soft">
            {Object.keys(g.roster).length}
            {' units on the roster, '}
            {g.questsDone.length}
            {' quests done.'}{' '}
            {b > 0 && (
              <Comp_le to={`/recruit?route=${l}`} className="text-woad underline">
                {b}
                {' ready to recruit'}
              </Comp_le>
            )}
          </p>
        </P>
        <P title="Favorites">
          {f.length ? (
            <ul className="space-y-1">
              {f.map((_) => (
                <li key={_.type + _.id}>
                  <Ae type={_.type} id={_.id}>
                    {_.name}
                  </Ae>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">Star any character or class to keep it here.</p>
          )}
        </P>
        <P title="Data">
          <p className="text-sm text-ink-soft">
            {'Growth rates for '}
            {B.known}
            {' of '}
            {B.total}
            {' units; '}
            {L.known}
            {' records checked in your game. Game version '}
            {t.manifest.gameVersion}.
          </p>
          <p className="mt-2 text-sm">
            <Comp_le to="/data" className="text-woad underline">
              See what's missing
            </Comp_le>
          </p>
        </P>
        <P title="Tier list mix">
          <div className="flex gap-1.5">
            {_l.map((_) => {
              let E = [...i.values()].filter((M) => M.finalTier === _).length;
              return (
                <span className="flex flex-col items-center gap-1 text-sm text-ink-soft" key={_}>
                  <Gt tier={_} size="sm" />
                  {E}
                </span>
              );
            })}
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {'Ranked classes, '}
            {s.settings.tierDifficulty === 'hard' ? 'Hard' : $e(s.settings.tierDifficulty)}
            {', '}
            {s.settings.tierPhase === 'part3' ? 'Part III' : 'Parts I\u2013II'}.
          </p>
        </P>
      </div>
    </>
  );
}
export { Comp_dk as dk };
function T2() {
  let { full: e, profile: t, updateProfile: a } = I(),
    s = !t.routeChosen;
  return (
    <section
      className={H('mb-8', s && 'rounded-lg border border-madder bg-madder-soft/30 p-4')}
      aria-label="Route you're playing"
    >
      {s && (
        <p className="mb-3">
          <span className="font-display text-2xl text-ink">Which route are you playing?</span>
          <span className="block text-sm text-ink-soft">
            Everything in the app follows this: rankings, roster, calendar, missables. You can
            switch any time.
          </span>
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {Ea.map((i) => {
          let r = e.characters.find((u) => u.id === i),
            n = t.progress[i],
            l = t.route === i && !s,
            c = t.finishedRoutes.includes(i);
          return (
            <button
              type="button"
              aria-pressed={l}
              onClick={() => a((u) => $c(u, i))}
              className={H(
                'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left',
                l
                  ? 'border-madder bg-cloth shadow-[inset_3px_0_0_var(--madder)]'
                  : 'border-thread bg-cloth/60 hover:bg-cloth',
              )}
              key={i}
            >
              <Comp_ze name={r?.name ?? Z[i]} url={r?.portrait?.url} size={40} />
              <span className="min-w-0">
                <span
                  className={H(
                    'block font-display text-lg leading-tight',
                    l ? 'text-ink' : 'text-ink-soft',
                  )}
                >
                  {Z[i]}'s Path
                </span>
                <span className="block text-xs text-ink-faint">
                  {c
                    ? 'Finished'
                    : n
                      ? `${n.part === 1 ? 'Part I' : n.part === 2 ? 'Part II' : 'Part III'}, ch. ${n.chapter}`
                      : 'Not started'}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
