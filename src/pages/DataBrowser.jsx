import { useMemo, useState } from 'react';

import {
  TextInput,
  Badge,
  Section,
  Button as Comp_ge,
  PageHeader as Comp_ve,
} from '../components/ui';

import { COLLECTIONS, buildEditedFiles } from '../data/collections';
import { computeCoverage } from '../lib/coverage';
import { classNames } from '../lib/format';
import { navigate, Link as Comp_le } from '../lib/router';
import { useApp } from '../state/AppProvider';
function Comp_ok({ type: e, id: t }) {
  let { data: a, full: s, bundled: i, user: r, editProblems: n } = useApp(),
    l = COLLECTIONS.find((o) => o.key === e),
    c = l ? (a[l.key] ?? []) : [],
    u = r.dataEdits,
    d = Object.values(u).reduce((o, m) => o + Object.keys(m).length, 0);
  return (
    <>
      <Comp_ve
        title="Data editor"
        sub="Every game fact lives in a JSON file under data/. Edit here with forms instead of by hand; your edits apply at once and stay on this device until you write them back to the repo."
      >
        {d > 0 && <E2 />}
      </Comp_ve>
      {n.length > 0 && (
        <div className="mb-4 rounded-md border border-madder/40 bg-madder-soft/50 p-3 text-sm">
          <p className="font-medium text-madder">
            These edits don't pass the schema, so they aren't applied:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {n.map((o) => (
              <li key={o.type + o.id}>
                <Comp_le to={`/data/${o.type}/${o.id}`} className="underline">
                  {o.type}/{o.id}
                </Comp_le>
                {': '}
                {o.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-[200px_260px_minmax(0,1fr)] gap-6">
        <nav aria-label="Data types">
          <ul className="space-y-0.5">
            {COLLECTIONS.map((o) => {
              let m = Object.keys(u[o.key] ?? {}).length;
              return (
                <li key={o.key}>
                  <Comp_le
                    to={`/data/${o.key}`}
                    className={classNames(
                      'flex justify-between rounded-md px-3 py-1.5 text-sm',
                      o.key === e ? 'bg-ink text-cloth' : 'text-ink-soft hover:bg-cloth',
                    )}
                  >
                    <span>{o.label}</span>
                    <span className="opacity-70">
                      {m ? `${m} edited` : (a[o.key]?.length ?? 0)}
                    </span>
                  </Comp_le>
                </li>
              );
            })}
          </ul>
        </nav>
        {l ? (
          <>
            <Comp_x2 type={l.key} list={c} selected={t} edited={u[l.key] ?? {}} />
            <div className="min-w-0">
              {t ? (
                <S2
                  type={l.key}
                  id={t}
                  list={c}
                  original={(i[l.key] ?? []).find((o) => o.id === t)}
                  current={(s[l.key] ?? []).find((o) => o.id === t) ?? u[l.key]?.[t]}
                  key={l.key + t}
                />
              ) : (
                <p className="text-ink-soft">Pick a record, or add a new one.</p>
              )}
            </div>
          </>
        ) : (
          <div className="col-span-2">
            <C2 />
          </div>
        )}
      </div>
    </>
  );
}
export { Comp_ok as ok };
function Comp_x2({ type: e, list: t, selected: a, edited: s }) {
  let [i, r] = (0, useState)(''),
    n = t
      .filter((l) => !i || `${l.name ?? ''} ${l.id}`.toLowerCase().includes(i.toLowerCase()))
      .sort((l, c) => String(l.name ?? l.id).localeCompare(String(c.name ?? c.id)));
  return (
    <div>
      <div className="flex gap-2">
        <TextInput
          value={i}
          onChange={(l) => r(l.target.value)}
          placeholder="Filter"
          aria-label="Filter records"
          className="min-w-0 flex-1"
        />
        <Comp_ge onClick={() => navigate(`/data/${e}/new`)}>New</Comp_ge>
      </div>
      <ul className="mt-2 max-h-[70vh] overflow-y-auto rounded-md border border-thread bg-cloth">
        {n.map((l) => (
          <li key={l.id}>
            <Comp_le
              to={`/data/${e}/${l.id}`}
              className={classNames(
                'flex items-center justify-between gap-2 px-3 py-1.5 text-sm',
                l.id === a ? 'bg-woad-soft' : 'hover:bg-cloth-2',
              )}
            >
              <span className="truncate">{l.name ?? l.id}</span>
              <span className="flex shrink-0 gap-1">
                {l.id in s && <Badge tone="weld">edited</Badge>}
                {l.verified === true && <Badge tone="moss">checked</Badge>}
              </span>
            </Comp_le>
          </li>
        ))}
        {Object.entries(s)
          .filter(([l, c]) => c === null && !t.some((u) => u.id === l))
          .map(([l]) => (
            <li className="px-3 py-1.5 text-sm text-ink-faint line-through" key={l}>
              {l}
            </li>
          ))}
      </ul>
    </div>
  );
}
function Zc(e) {
  return Array.isArray(e)
    ? []
    : e && typeof e == 'object'
      ? Object.fromEntries(Object.entries(e).map(([t, a]) => [t, Zc(a)]))
      : typeof e == 'boolean'
        ? false
        : null;
}
function S2({ type: e, id: t, list: a, original: s, current: i }) {
  let { update: r, user: n } = useApp(),
    l = COLLECTIONS.find((C) => C.key === e),
    c = t === 'new',
    u = (0, useMemo)(
      () =>
        !c && i
          ? structuredClone(i)
          : {
              ...Zc(a[0] ?? {}),
              id: '',
              name: '',
              sources: [],
              verified: false,
              since: '1.0.0',
            },
      [c, i, a],
    ),
    [d, o] = (0, useState)(u),
    [m, f] = (0, useState)(null),
    [g, y] = (0, useState)([]),
    [b, h] = (0, useState)(false),
    p = !!n.dataEdits[e]?.[t];
  if (!c && !i)
    return (
      <p className="text-ink-soft">No record “{t}”. It may be hidden by the spoiler shield.</p>
    );
  let v = () => {
      let C = d;
      if (m != null)
        try {
          C = JSON.parse(m);
        } catch (S) {
          y([`Raw JSON doesn't parse: ${S.message}`]);
          return;
        }
      let B = l.schema.safeParse(C);
      if (!B.success) {
        y(B.error.issues.map((S) => `${S.path.join('.') || 'record'}: ${S.message}`));
        return;
      }
      let L = B.data.id;
      if (c && a.some((S) => S.id === L)) {
        y([`An entry with id \u201C${L}\u201D already exists.`]);
        return;
      }
      (y([]),
        r((S) => ({
          ...S,
          dataEdits: {
            ...S.dataEdits,
            [e]: {
              ...(S.dataEdits[e] ?? {}),
              [L]: B.data,
            },
          },
        })),
        h(true),
        setTimeout(() => h(false), 1600),
        c && navigate(`/data/${e}/${L}`));
    },
    w = () => {
      (r((C) => {
        let B = {
          ...(C.dataEdits[e] ?? {}),
        };
        return (
          delete B[t],
          {
            ...C,
            dataEdits: {
              ...C.dataEdits,
              [e]: B,
            },
          }
        );
      }),
        s ? o(structuredClone(s)) : navigate(`/data/${e}`));
    },
    A = () => {
      confirm(
        `Delete ${d.name || t}? You can undo this with "Undo my edits" until you write changes back.`,
      ) &&
        (r((C) => ({
          ...C,
          dataEdits: {
            ...C.dataEdits,
            [e]: {
              ...(C.dataEdits[e] ?? {}),
              [t]: null,
            },
          },
        })),
        navigate(`/data/${e}`));
    };
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-display text-2xl">
          {c ? `New ${l.label.toLowerCase().replace(/s$/, '')}` : String(d.name ?? t)}
        </h2>
        <Comp_ge onClick={() => f(m == null ? JSON.stringify(d, null, 2) : null)}>
          {m == null ? 'Raw JSON' : 'Back to form'}
        </Comp_ge>
        {p && <Comp_ge onClick={w}>Undo my edits</Comp_ge>}
        {!c && (
          <Comp_ge tone="danger" onClick={A}>
            Delete
          </Comp_ge>
        )}
        <Comp_ge tone="primary" onClick={v}>
          {b ? 'Saved' : 'Save'}
        </Comp_ge>
      </div>
      <p className="mb-3 text-sm text-ink-soft">
        Leave a field empty when you don't know it; it's stored as null and shown as a dash, never
        as 0. Tick “verified” once you've checked the record in your game.
      </p>
      {g.length > 0 && (
        <ul className="mb-3 list-disc rounded-md bg-madder-soft/60 py-2 pr-3 pl-8 text-sm text-madder">
          {g.map((C) => (
            <li key={C}>{C}</li>
          ))}
        </ul>
      )}
      {m != null ? (
        <textarea
          value={m}
          onChange={(C) => f(C.target.value)}
          spellCheck={false}
          rows={30}
          className="w-full rounded-md border border-thread bg-cloth p-3 font-mono text-xs text-ink"
          aria-label="Raw JSON"
        />
      ) : (
        <div className="rounded-lg border border-thread bg-cloth p-4">
          <Ff value={d} onChange={(C) => o(C)} templates={a} path={[]} top />
        </div>
      )}
    </div>
  );
}
function Qc(e, t) {
  for (let a of e) {
    let s = a;
    for (let i of t) {
      if (s == null || typeof s != 'object') {
        s = undefined;
        break;
      }
      s = s[typeof i == 'number' ? 0 : i];
    }
    if (s != null) return s;
  }
}
function Comp_nk({ k: e, value: t, onChange: a, templates: s, path: i }) {
  let r = t ?? Qc(s, i),
    n = <span className="text-sm text-ink-soft">{e}</span>;
  if (typeof r == 'boolean' && t == null)
    return (
      <label className="flex items-center justify-between gap-2">
        {n}
        <select
          value=""
          onChange={(c) => a(c.target.value === '' ? null : c.target.value === 'yes')}
          className="rounded border border-thread bg-cloth px-2 py-0.5 text-sm"
        >
          <option value="">Unknown</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </label>
    );
  if (typeof r == 'boolean')
    return (
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={t === true} onChange={(c) => a(c.target.checked)} />
        {n}
      </label>
    );
  if (
    typeof r == 'number' ||
    (r === undefined &&
      /^(hp|str|mag|spd|dex|def|res|lck|cha|bld|might|hit|crit|weight|uses|price)$/.test(e))
  )
    return (
      <label className="flex items-center justify-between gap-2">
        {n}
        <input
          type="number"
          value={t == null ? '' : String(t)}
          onChange={(c) => a(c.target.value === '' ? null : Number(c.target.value))}
          placeholder="unknown"
          className="w-24 rounded border border-thread bg-cloth px-2 py-0.5 text-right text-sm tabular"
        />
      </label>
    );
  if (Array.isArray(r)) return <F2 k={e} value={t ?? []} onChange={a} templates={s} path={i} />;
  if (r && typeof r == 'object')
    return t == null ? (
      <div className="flex items-center justify-between">
        {n}
        <button type="button" className="text-sm text-woad underline" onClick={() => a(Zc(r))}>
          Add
        </button>
      </div>
    ) : (
      <fieldset className="rounded-md border border-thread/70 px-3 pt-1 pb-3">
        <legend className="px-1 text-sm text-ink-soft">{e}</legend>
        <Ff value={t} onChange={a} templates={s} path={i} />
        <button
          type="button"
          className="mt-2 text-xs text-ink-faint underline"
          onClick={() => a(null)}
        >
          {'Mark '}
          {e}
          {' unknown'}
        </button>
      </fieldset>
    );
  let l = t == null ? '' : String(t);
  return (
    <label className="block">
      {n}
      {l.length > 80 || e === 'effect' || e === 'note' || e === 'notes' ? (
        <textarea
          value={l}
          onChange={(c) => a(c.target.value === '' ? null : c.target.value)}
          rows={2}
          className="mt-0.5 w-full rounded border border-thread bg-cloth px-2 py-1 text-sm"
        />
      ) : (
        <input
          value={l}
          onChange={(c) =>
            a(c.target.value === '' ? (e === 'id' || e === 'name' ? '' : null) : c.target.value)
          }
          placeholder={e === 'id' ? 'lowercase-slug' : 'unknown'}
          className="mt-0.5 w-full rounded border border-thread bg-cloth px-2 py-1 text-sm"
        />
      )}
    </label>
  );
}
function Ff({ value: e, onChange: t, templates: a, path: s, top: i }) {
  let [r, n] = (0, useState)(''),
    l = Object.entries(e ?? {}),
    c = l.filter(([o, m]) => !lk(m, Qc(a, [...s, o]))),
    u = l.filter(([o, m]) => lk(m, Qc(a, [...s, o]))),
    d = (o, m) =>
      t({
        ...e,
        [o]: m,
      });
  return (
    <div className="space-y-3">
      <div
        className={classNames(
          'grid gap-x-6 gap-y-2',
          i ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3',
        )}
      >
        {c.map(([o, m]) => (
          <Comp_nk
            k={o}
            value={m}
            onChange={(f) => d(o, f)}
            templates={a}
            path={[...s, o]}
            key={o}
          />
        ))}
      </div>
      {u.map(([o, m]) => (
        <Comp_nk k={o} value={m} onChange={(f) => d(o, f)} templates={a} path={[...s, o]} key={o} />
      ))}
      {!i && (
        <div className="flex gap-2 pt-1">
          <input
            value={r}
            onChange={(o) => n(o.target.value)}
            placeholder="new field"
            aria-label="New field name"
            className="w-32 rounded border border-thread bg-cloth px-2 py-0.5 text-xs"
          />
          <button
            type="button"
            disabled={!r || r in e}
            className="text-xs text-woad underline disabled:opacity-40"
            onClick={() => (d(r, null), n(''))}
          >
            Add field
          </button>
        </div>
      )}
    </div>
  );
}
var lk = (e, t) => {
  let a = e ?? t;
  return (a != null && typeof a == 'object') || (typeof e == 'string' && e.length > 80);
};
function F2({ k: e, value: t, onChange: a, templates: s, path: i }) {
  let r = Qc(s, [...i, 0]),
    n = (t[0] ?? r) != null && typeof (t[0] ?? r) == 'object',
    [l, c] = (0, useState)('');
  return n ? (
    <fieldset className="rounded-md border border-thread/70 px-3 pt-1 pb-3">
      <legend className="px-1 text-sm text-ink-soft">
        {e}
        {' ('}
        {t.length})
      </legend>
      <ol className="space-y-2">
        {t.map((u, d) => (
          <li className="rounded border border-thread/60 p-2" key={d}>
            <Ff
              value={u}
              onChange={(o) => a(t.map((m, f) => (f === d ? o : m)))}
              templates={s}
              path={[...i, d]}
            />
            <button
              type="button"
              onClick={() => a(t.filter((o, m) => m !== d))}
              className="mt-1 text-xs text-madder underline"
            >
              Remove
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => a([...t, Zc(t[0] ?? r ?? {})])}
        className="mt-2 text-sm text-woad underline"
      >
        Add entry
      </button>
    </fieldset>
  ) : (
    <div>
      <span className="text-sm text-ink-soft">{e}</span>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        {t.map((u, d) => (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-cloth-2 px-2 py-0.5 text-sm"
            key={d}
          >
            {String(u)}
            <button
              type="button"
              aria-label={`Remove ${u}`}
              onClick={() => a(t.filter((o, m) => m !== d))}
              className="text-ink-faint hover:text-madder"
            >
              ×
            </button>
          </span>
        ))}
        <input
          value={l}
          onChange={(u) => c(u.target.value)}
          onKeyDown={(u) => {
            u.key === 'Enter' &&
              l.trim() &&
              (u.preventDefault(), a([...t, typeof r == 'number' ? Number(l) : l.trim()]), c(''));
          }}
          placeholder="add, then Enter"
          className="w-40 rounded border border-thread bg-cloth px-2 py-0.5 text-sm"
        />
      </div>
    </div>
  );
}
function C2() {
  let { full: e } = useApp(),
    t = computeCoverage(e);
  return (
    <Section title="What's still unknown" aside="Fill these from guides or your own game">
      <table className="w-full max-w-xl text-sm">
        <tbody>
          {t.map((a) => (
            <tr className="border-b border-thread/60" key={a.label}>
              <td className="py-1.5">{a.label}</td>
              <td className="w-48 py-1.5">
                <div className="h-2 rounded-full bg-cloth-2">
                  <div
                    className="h-2 rounded-full bg-moss"
                    style={{
                      width: `${(a.known / Math.max(1, a.total)) * 100}%`,
                    }}
                  />
                </div>
              </td>
              <td className="w-20 py-1.5 text-right tabular text-ink-soft">
                {a.known}/{a.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 max-w-[70ch] text-sm text-ink-soft">
        {'Data version '}
        {e.manifest.dataVersion}
        {', game version '}
        {e.manifest.gameVersion}
        {'. '}
        {e.manifest.generatedFrom}.
      </p>
    </Section>
  );
}
var A2 = () =>
  window.showDirectoryPicker({
    mode: 'readwrite',
    id: 'fw-data',
  });
function E2() {
  let { bundled: e, full: t, user: a, update: s } = useApp(),
    [i, r] = (0, useState)(null),
    n = (0, useMemo)(() => buildEditedFiles(e, t, a.dataEdits), [e, t, a.dataEdits]),
    l = Object.keys(n).length,
    c = () =>
      s((o) => ({
        ...o,
        dataEdits: {},
      })),
    u = async () => {
      try {
        let o = await A2();
        try {
          await o.getFileHandle('manifest.json');
        } catch {
          r("That folder has no manifest.json. Pick the repo's data folder.");
          return;
        }
        for (let [m, f] of Object.entries(n)) {
          let g = m.split('/'),
            y = o;
          for (let v of g.slice(0, -1))
            y = await y.getDirectoryHandle(v, {
              create: true,
            });
          let b = g[g.length - 1];
          if (f === null) {
            await y.removeEntry(b).catch(() => {});
            continue;
          }
          let p = await (
            await y.getFileHandle(b, {
              create: true,
            })
          ).createWritable();
          (await p.write(
            JSON.stringify(f, null, 2) +
              `
`,
          ),
            await p.close());
        }
        r(
          `Wrote ${l} file${l > 1 ? 's' : ''}. Run npm run validate and npm run diff, then commit. Your edits stay here until you clear them.`,
        );
      } catch (o) {
        o.name !== 'AbortError' && r(`Couldn't write: ${o.message}`);
      }
    },
    d = () => {
      let o = new Blob(
          [
            JSON.stringify(
              {
                kind: 'fortunes-weave-data-changes',
                createdAt: new Date().toISOString(),
                files: n,
              },
              null,
              2,
            ),
          ],
          {
            type: 'application/json',
          },
        ),
        m = document.createElement('a');
      ((m.href = URL.createObjectURL(o)),
        (m.download = `data-changes-${new Date().toISOString().slice(0, 10)}.json`),
        m.click(),
        setTimeout(() => URL.revokeObjectURL(m.href), 1e3),
        r('Downloaded. In the repo, run: npm run apply-changes -- path/to/that-file.json'));
    };
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        {'showDirectoryPicker' in window && (
          <Comp_ge tone="primary" onClick={u}>
            {'Write '}
            {l}
            {' file'}
            {l > 1 ? 's' : ''}
            {' to data folder'}
          </Comp_ge>
        )}
        <Comp_ge onClick={d}>Download changes</Comp_ge>
        <Comp_ge tone="danger" onClick={() => confirm('Discard all your data edits?') && c()}>
          Discard edits
        </Comp_ge>
      </div>
      {i && <p className="max-w-md text-right text-sm text-ink-soft">{i}</p>}
    </div>
  );
}
