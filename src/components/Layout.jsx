import { useEffect, useRef, useState } from 'react';

import { Yw, wf } from './AskCompanion';
import { H } from '../lib/format';
import { Z } from '../lib/labels';
import { Pc, St, ct, le as Comp_le } from '../lib/router';
import { kc } from '../lib/search';
import { I } from '../state/AppProvider';
var $w = () => window.dispatchEvent(new Event('fw:ask-open'));
var t2 = [
  {
    to: '/',
    label: 'Overview',
    match: '',
  },
  {
    to: '/characters',
    label: 'Characters',
    match: 'characters',
  },
  {
    to: '/classes',
    label: 'Classes',
    match: 'classes',
  },
  {
    to: '/weapons',
    label: 'Weapons',
    match: 'weapons',
  },
  {
    to: '/magic/whiteMagic',
    label: 'Magic and arts',
    match: 'magic',
  },
  {
    to: '/items',
    label: 'Items and mounts',
    match: 'items',
  },
  {
    to: '/quests',
    label: 'Quests',
    match: 'quests',
  },
];
var a2 = [
  {
    to: '/tiers/classes',
    label: 'Class tier list',
    match: 'tiers/classes',
  },
  {
    to: '/tiers/characters',
    label: 'Character tier list',
    match: 'tiers/characters',
  },
];
var s2 = [
  {
    to: '/roster',
    label: 'Roster and Renown',
    match: 'roster',
  },
  {
    to: '/recruit',
    label: 'Recruitment',
    match: 'recruit',
  },
  {
    to: '/calendar',
    label: 'Calendar',
    match: 'calendar',
  },
  {
    to: '/missables',
    label: 'Missables and checklist',
    match: 'missables',
  },
  {
    to: '/supports',
    label: 'Supports and gifts',
    match: 'supports',
  },
  {
    to: '/stable',
    label: 'Stable',
    match: 'stable',
  },
];
var i2 = [
  {
    to: '/builder',
    label: 'Route team builder',
    match: 'builder',
  },
  {
    to: '/team',
    label: 'Team analyzer',
    match: 'team',
  },
  {
    to: '/calc',
    label: 'Damage calculator',
    match: 'calc',
  },
  {
    to: '/draw',
    label: "Fortune's Draw",
    match: 'draw',
  },
];
var r2 = [
  {
    to: '/data',
    label: 'Data editor',
    match: 'data',
  },
  {
    to: '/profile',
    label: 'Playthrough and backup',
    match: 'profile',
  },
];
export function Qw({ children: e }) {
  let t = ct(),
    { profile: a, user: s, hidden: i, editProblems: r } = I(),
    [n, l] = (0, useState)(false),
    [c, u] = (0, useState)(false),
    d = wf(),
    o = t.parts.join('/');
  ((0, useEffect)(() => u(false), [t.href]),
    (0, useEffect)(() => {
      let b = (h) => {
        ((h.key === 'k' && (h.metaKey || h.ctrlKey)) ||
          (h.key === '/' && !/input|textarea|select/i.test(h.target?.tagName))) &&
          (h.preventDefault(), l(true));
      };
      return (
        window.addEventListener('keydown', b),
        () => window.removeEventListener('keydown', b)
      );
    }, []));
  let m = Object.values(i).reduce((b, h) => b + h, 0),
    f = a.progress[a.route],
    g = !s.backup.lastExportAt || Date.now() - Date.parse(s.backup.lastExportAt) > 7 * 864e5,
    y = (b) => {
      let h = b.match === '' ? o === '' : o === b.match || o.startsWith(b.match + '/');
      return (
        <li key={b.to}>
          <Comp_le
            to={b.to}
            aria-current={h ? 'page' : undefined}
            className={H(
              'block rounded-md px-3 py-1.5 text-[15px]',
              h
                ? 'bg-cloth text-ink shadow-[inset_3px_0_0_var(--madder)]'
                : 'text-ink-soft hover:bg-cloth/60 hover:text-ink',
            )}
          >
            {b.label}
          </Comp_le>
        </li>
      );
    };
  return (
    <div className="flex h-full flex-col md:flex-row">
      <div className="weave flex items-center justify-between gap-3 px-4 py-3 text-white md:hidden">
        <Comp_le to="/" className="font-display text-xl leading-none">
          Fortune's Weave
        </Comp_le>
        <span className="flex gap-2">
          <button
            type="button"
            onClick={() => l(true)}
            className="rounded-md border border-white/30 px-3 py-1 text-sm"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => u((b) => !b)}
            aria-expanded={c}
            className="rounded-md border border-white/30 px-3 py-1 text-sm"
          >
            {c ? 'Close' : 'Menu'}
          </button>
        </span>
      </div>
      <aside
        className={H(
          c ? 'fixed inset-x-0 top-[52px] bottom-0 z-40 flex' : 'hidden',
          'w-full shrink-0 flex-col border-r border-thread bg-bg md:static md:flex md:w-60',
        )}
      >
        <div className="weave hidden px-4 pt-5 pb-4 text-white md:block">
          <Comp_le to="/" className="block">
            <span className="block font-display text-[22px] leading-none">Fortune's Weave</span>
            <span className="mt-1 block text-sm text-white/70">Companion</span>
          </Comp_le>
        </div>
        <button
          type="button"
          onClick={() => l(true)}
          className="mx-3 mt-3 flex items-center justify-between rounded-md border border-thread bg-cloth px-3 py-1.5 text-left text-sm text-ink-faint hover:text-ink"
        >
          <span>Search anything</span>
          <kbd className="rounded border border-thread px-1.5 text-xs">Ctrl K</kbd>
        </button>
        <nav className="mt-3 flex-1 overflow-y-auto px-2 pb-4" aria-label="Main">
          <ul className="space-y-0.5">{t2.map(y)}</ul>
          <p className="mt-5 mb-1 px-3 text-sm font-display text-ink-faint">Playthrough</p>
          <ul className="space-y-0.5">{s2.map(y)}</ul>
          <p className="mt-5 mb-1 px-3 text-sm font-display text-ink-faint">Tools</p>
          <ul className="space-y-0.5">
            {d && (
              <li>
                <button
                  type="button"
                  onClick={() => (u(false), $w())}
                  className="block w-full rounded-md px-3 py-1.5 text-left text-[15px] text-ink-soft hover:bg-cloth/60 hover:text-ink"
                >
                  {'Ask the Companion '}
                  <span className="text-xs text-ink-faint">Ctrl+J</span>
                </button>
              </li>
            )}
            {i2.map(y)}
          </ul>
          <p className="mt-5 mb-1 px-3 text-sm font-display text-ink-faint">Rankings</p>
          <ul className="space-y-0.5">{a2.map(y)}</ul>
          <p className="mt-5 mb-1 px-3 text-sm font-display text-ink-faint">Yours</p>
          <ul className="space-y-0.5">{r2.map(y)}</ul>
        </nav>
        <Comp_le
          to="/profile"
          className="block border-t border-thread px-4 py-3 text-sm hover:bg-cloth/60"
        >
          <span className="block font-medium text-ink">{a.name}</span>
          <span className="block text-ink-soft">
            {Z[a.route]}
            {"'s Path, "}
            {f
              ? f.part === 1
                ? `Part I ch. ${f.chapter}`
                : f.part === 2
                  ? `Part II ch. ${f.chapter}`
                  : 'Part III'
              : 'not started'}
          </span>
          <span className="mt-0.5 block text-ink-faint">
            {s.settings.spoilerMode === 'all'
              ? 'Spoiler shield off'
              : m
                ? `${m} spoilers hidden`
                : 'Spoiler shield on'}
          </span>
          {g && <span className="mt-1 block text-weld">Backup due — export from here</span>}
          {r.length > 0 && (
            <span className="mt-1 block text-madder">
              {r.length}
              {' data edit(s) failed checks'}
            </span>
          )}
        </Comp_le>
      </aside>
      <main id="main" className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1280px] px-4 py-6 md:px-10 md:py-8">{e}</div>
      </main>
      {n && <Comp_n2 onClose={() => l(false)} />}
      <Yw />
    </div>
  );
}
function Comp_n2({ onClose: e }) {
  let { searchIndex: t } = I(),
    [a, s] = (0, useState)(''),
    [i, r] = (0, useState)(0),
    n = (0, useRef)(null),
    l = kc(t, a, 14);
  ((0, useEffect)(() => n.current?.focus(), []), (0, useEffect)(() => r(0), [a]));
  let c = (u) => {
    (St(Pc(u.doc.type, u.doc.id)), e());
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 pt-[12vh]"
      onMouseDown={e}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-[560px] max-w-[92vw] overflow-hidden rounded-xl border border-thread bg-cloth shadow-2xl"
        onMouseDown={(u) => u.stopPropagation()}
      >
        <input
          ref={n}
          value={a}
          onChange={(u) => s(u.target.value)}
          onKeyDown={(u) => {
            (u.key === 'Escape' && e(),
              u.key === 'ArrowDown' &&
                (u.preventDefault(), r((d) => Math.min(l.length - 1, d + 1))),
              u.key === 'ArrowUp' && (u.preventDefault(), r((d) => Math.max(0, d - 1))),
              u.key === 'Enter' && l[i] && c(l[i]));
          }}
          placeholder="A unit, class, weapon, spell, art, quest… (Faith and Lances work too)"
          className="w-full border-b border-thread bg-transparent px-4 py-3 text-lg text-ink outline-none placeholder:text-ink-faint"
          role="combobox"
          aria-expanded={l.length > 0}
          aria-controls="palette-results"
        />
        <ul id="palette-results" role="listbox" className="max-h-[55vh] overflow-y-auto py-1">
          {a && !l.length && (
            <li className="px-4 py-3 text-ink-soft">
              No match for “{a}”. Spoiler-hidden entries don't appear here.
            </li>
          )}
          {l.map((u, d) => (
            <li role="option" aria-selected={d === i} key={u.doc.type + u.doc.id}>
              <button
                type="button"
                onMouseEnter={() => r(d)}
                onClick={() => c(u)}
                className={H(
                  'flex w-full items-baseline justify-between gap-4 px-4 py-2 text-left',
                  d === i && 'bg-woad-soft',
                )}
              >
                <span className="text-ink">
                  {u.doc.name}
                  {u.matched !== u.doc.name && (
                    <span className="ml-2 text-sm text-ink-faint">matched “{u.matched}”</span>
                  )}
                </span>
                <span className="text-sm text-ink-soft">{u.doc.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
