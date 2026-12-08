import { useMemo, useState } from 'react';

import { H, bf } from '../lib/format';
import { mn } from '../lib/labels';
import { le as Comp_le } from '../lib/router';
import { I } from '../state/AppProvider';
export function Pe({ v: e, suffix: t = '' }) {
  return e == null || e === '' ? (
    <span className="text-ink-faint" title="Not known yet">
      –
    </span>
  ) : (
    <span className="tabular">
      {e}
      {t}
    </span>
  );
}
export function Gt({ tier: e, title: t, size: a = 'md' }) {
  let s = a === 'lg' ? 'w-11 h-11 text-2xl' : a === 'sm' ? 'w-6 h-6 text-sm' : 'w-8 h-8 text-lg';
  if (!e)
    return (
      <span
        title={t ?? 'Unranked'}
        className={H(
          s,
          'inline-grid place-items-center rounded-full border border-dashed border-thread text-ink-faint font-display',
        )}
      >
        ?
      </span>
    );
  let i = mn[e];
  return (
    <span
      title={t}
      className={H(
        s,
        i.bg,
        i.fg,
        'inline-grid place-items-center rounded-full font-display leading-none',
      )}
    >
      {e}
    </span>
  );
}
export function K({ children: e, tone: t = 'plain', title: a }) {
  let s = {
    plain: 'bg-cloth-2 text-ink-soft',
    madder: 'bg-madder-soft text-madder',
    weld: 'bg-weld-soft text-weld',
    woad: 'bg-woad-soft text-woad',
    moss: 'bg-moss-soft text-moss',
    warn: 'bg-weld-soft text-weld',
  }[t];
  return (
    <span
      title={a}
      className={H(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        s,
      )}
    >
      {e}
    </span>
  );
}
export function P({ title: e, aside: t, children: a, id: s }) {
  return (
    <section id={s} className="mt-8 first:mt-0">
      <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-thread pb-1.5">
        <h2 className="font-display text-xl text-ink">{e}</h2>
        {t && <div className="text-sm text-ink-soft">{t}</div>}
      </div>
      {a}
    </section>
  );
}
function Comp_ve({ title: e, sub: t, children: a }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl leading-tight text-ink">{e}</h1>
        {t && <p className="mt-1 max-w-[70ch] text-ink-soft">{t}</p>}
      </div>
      {a && <div className="flex flex-wrap items-center gap-2">{a}</div>}
    </header>
  );
}
export { Comp_ve as ve };
var Iw = ['#a3243b', '#34478a', '#9a6f12', '#4d6b3c', '#6a3f8a', '#2f6f73'];
function Comp_ze({ name: e, url: t, size: a = 48, className: s }) {
  let { user: i } = I(),
    [r, n] = (0, useState)(false),
    l = e
      .split(/[\s-]+/)
      .map((d) => d[0])
      .join('')
      .slice(0, 2),
    c = Iw[[...e].reduce((d, o) => d + o.charCodeAt(0), 0) % Iw.length],
    u = i.settings.portraits && t && !r;
  return (
    <span
      className={H(
        'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-display text-white',
        s,
      )}
      style={{
        width: a,
        height: a,
        background: c,
        fontSize: a * 0.38,
      }}
      aria-hidden={!!u}
    >
      {u ? (
        <img
          src={t}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => n(true)}
          className="h-full w-full object-cover object-top"
          style={{
            background: 'var(--cloth-2)',
          }}
        />
      ) : (
        <span aria-hidden>{l}</span>
      )}
    </span>
  );
}
export { Comp_ze as ze };
function Comp_Sx({ on: e }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
      <path
        d="M10 1.8l2.5 5.3 5.7.7-4.2 3.9 1.1 5.7L10 14.6l-5.1 2.8 1.1-5.7L1.8 7.8l5.7-.7z"
        fill={e ? 'var(--weld)' : 'none'}
        stroke={e ? 'var(--weld)' : 'currentColor'}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Ic({ k: e, label: t }) {
  let { user: a, update: s } = I(),
    i = a.favorites.includes(e);
  return (
    <button
      type="button"
      onClick={() =>
        s((r) => ({
          ...r,
          favorites: i ? r.favorites.filter((n) => n !== e) : [...r.favorites, e],
        }))
      }
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-ink-soft hover:bg-cloth-2"
      aria-pressed={i}
    >
      <Comp_Sx on={i} /> {i ? 'Favorite' : `Favorite ${t}`}
    </button>
  );
}
export function Hc({ k: e, placeholder: t }) {
  let { user: a, update: s } = I();
  return (
    <textarea
      value={a.notes[e] ?? ''}
      onChange={(i) => {
        let r = i.target.value;
        s((n) => {
          let l = {
            ...n.notes,
          };
          return (
            r ? (l[e] = r) : delete l[e],
            {
              ...n,
              notes: l,
            }
          );
        });
      }}
      placeholder={t ?? 'Your notes'}
      rows={3}
      className="w-full resize-y rounded-md border border-thread bg-cloth px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
    />
  );
}
export function De({ value: e, options: t, onChange: a, label: s }) {
  return (
    <div
      role="radiogroup"
      aria-label={s}
      className="inline-flex rounded-lg border border-thread bg-cloth p-0.5"
    >
      {t.map((i) => (
        <button
          type="button"
          role="radio"
          aria-checked={e === i.value}
          disabled={i.disabled}
          title={i.title}
          onClick={() => a(i.value)}
          className={H(
            'rounded-md px-3 py-1 text-sm',
            e === i.value ? 'bg-ink text-cloth' : 'text-ink-soft hover:text-ink',
            i.disabled && 'cursor-not-allowed opacity-40 hover:text-ink-soft',
          )}
          key={i.value}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}
export function Ot({ value: e, onChange: t, children: a, label: s, className: i }) {
  return (
    <label className={H('inline-flex items-center gap-2 text-sm text-ink-soft', i)}>
      <span>{s}</span>
      <select
        value={e}
        onChange={(r) => t(r.target.value)}
        className="rounded-md border border-thread bg-cloth px-2 py-1 text-ink"
      >
        {a}
      </select>
    </label>
  );
}
export function Ce(e) {
  return (
    <input
      {...e}
      className={H(
        'rounded-md border border-thread bg-cloth px-3 py-1.5 text-sm text-ink placeholder:text-ink-faint',
        e.className,
      )}
    />
  );
}
function Comp_ge({ children: e, tone: t = 'plain', className: a, ...s }) {
  let i = {
    plain: 'border border-thread bg-cloth text-ink hover:bg-cloth-2',
    primary: 'bg-ink text-cloth hover:opacity-90',
    danger: 'border border-madder text-madder hover:bg-madder-soft',
  }[t];
  return (
    <button
      type="button"
      {...s}
      className={H(
        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm disabled:opacity-40',
        i,
        a,
      )}
    >
      {e}
    </button>
  );
}
export { Comp_ge as ge };
export function Hw({ base: e, cls: t, mount: a, total: s, partial: i }) {
  if (e == null) return <Pe v={null} />;
  let r = (c) => `${Math.max(0, Math.min(100, c))}%`,
    n = t ?? 0,
    l = a ?? 0;
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-cloth-2" aria-hidden>
        <div
          className="absolute inset-y-0 left-0 bg-woad"
          style={{
            width: r(Math.min(e, e + n)),
          }}
        />
        {n > 0 && (
          <div
            className="absolute inset-y-0 bg-weld"
            style={{
              left: r(e),
              width: r(n),
            }}
          />
        )}
        {l > 0 && (
          <div
            className="absolute inset-y-0 bg-moss"
            style={{
              left: r(e + Math.max(0, n)),
              width: r(l),
            }}
          />
        )}
      </div>
      <span className="w-12 text-right tabular text-sm">
        {s}%{i ? '+' : ''}
      </span>
    </div>
  );
}
export function Ta({
  rows: e,
  columns: t,
  rowKey: a,
  onRow: s,
  initialSort: i,
  selected: r,
  empty: n,
}) {
  let [l, c] = (0, useState)({
      key: i ?? t[0].key,
      dir: 1,
    }),
    u = (0, useMemo)(() => {
      let d = t.find((o) => o.key === l.key) ?? t[0];
      return [...e].sort((o, m) => {
        let f = d.value(o),
          g = d.value(m);
        return f == null && g == null
          ? 0
          : f == null
            ? 1
            : g == null
              ? -1
              : typeof f == 'number' && typeof g == 'number'
                ? (f - g) * l.dir
                : String(f).localeCompare(String(g)) * l.dir;
      });
    }, [e, t, l]);
  return e.length ? (
    <div className="overflow-x-auto rounded-lg border border-thread bg-cloth">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-thread text-left text-ink-soft">
            {t.map((d) => (
              <th
                scope="col"
                className={H(
                  'px-3 py-2 font-medium whitespace-nowrap',
                  d.align === 'right' && 'text-right',
                )}
                title={d.title}
                key={d.key}
              >
                <button
                  type="button"
                  className="inline-flex items-center gap-1 hover:text-ink"
                  onClick={() =>
                    c((o) => ({
                      key: d.key,
                      dir: o.key === d.key ? -o.dir : typeof d.value(e[0]) == 'number' ? -1 : 1,
                    }))
                  }
                >
                  {d.label}
                  <span className="text-xs" aria-hidden>
                    {l.key === d.key ? (l.dir === 1 ? '\u25B2' : '\u25BC') : ''}
                  </span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {u.map((d) => {
            let o = a(d);
            return (
              <tr
                onClick={s ? () => s(d) : undefined}
                className={H(
                  'border-b border-thread/60 last:border-0',
                  s && 'cursor-pointer hover:bg-cloth-2',
                  r === o && 'bg-woad-soft/60',
                )}
                key={o}
              >
                {t.map((m) => (
                  <td
                    className={H(
                      'px-3 py-1.5 align-top',
                      m.align === 'right' && 'text-right tabular',
                      m.className,
                    )}
                    key={m.key}
                  >
                    {m.render ? m.render(d) : <Pe v={m.value(d)} />}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <>{n ?? <p className="py-6 text-ink-soft">Nothing matches these filters.</p>}</>
  );
}
function Comp_mi({ sources: e }) {
  return e.length ? (
    <ul className="space-y-1 text-sm">
      {e.map((t) => (
        <li className="truncate" key={t}>
          <a
            href={t}
            target="_blank"
            rel="noreferrer"
            className="text-woad underline decoration-thread underline-offset-2 hover:decoration-woad"
          >
            {bf(t)}
          </a>
        </li>
      ))}
    </ul>
  ) : null;
}
export { Comp_mi as mi };
export function Ae({ type: e, id: t, children: a, className: s }) {
  return (
    <Comp_le
      to={e === 'character' ? `/characters/${t}` : `/classes/${t}`}
      className={H(
        'text-ink underline decoration-thread underline-offset-2 hover:decoration-madder',
        s,
      )}
    >
      {a}
    </Comp_le>
  );
}
export function Uc({ type: e, id: t }) {
  let { full: a, update: s } = I(),
    i = a[e]?.find((r) => r.id === t);
  return i ? (
    <label
      className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-soft"
      title="Tick once you've checked this record against your own game"
    >
      <input
        type="checkbox"
        checked={!!i.verified}
        onChange={(r) => {
          let n = r.target.checked;
          s((l) => ({
            ...l,
            dataEdits: {
              ...l.dataEdits,
              [e]: {
                ...(l.dataEdits[e] ?? {}),
                [t]: {
                  ...i,
                  verified: n,
                },
              },
            },
          }));
        }}
        className="accent-[var(--moss)]"
      />
      Checked in my game
    </label>
  ) : null;
}
