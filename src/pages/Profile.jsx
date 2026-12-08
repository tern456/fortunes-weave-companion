import { useRef, useState } from 'react';

import {
  TextInput,
  SegmentedControl,
  Badge,
  SelectField,
  Section,
  Button as Comp_ge,
  PageHeader as Comp_ve,
} from '../components/ui';
import { classNames } from '../lib/format';
import { ROUTE_NAMES } from '../lib/labels';
import { switchRoute } from '../lib/routeState';
import { ROUTE_IDS, isUserStateBackup, normalizeUserState, createProfile } from '../lib/userState';
import { useApp } from '../state/AppProvider';
var Af = 'fortunes-weave-backup.json';
function kk(e) {
  return JSON.stringify(
    {
      ...e,
      backup: {
        ...e.backup,
        gistToken: null,
      },
    },
    null,
    2,
  );
}
function yk(e) {
  let t = new Blob([kk(e)], {
      type: 'application/json',
    }),
    a = document.createElement('a');
  ((a.href = URL.createObjectURL(t)),
    (a.download = `fortunes-weave-backup-${new Date().toISOString().slice(0, 10)}.json`),
    a.click(),
    setTimeout(() => URL.revokeObjectURL(a.href), 1e3));
}
async function Ef(e, t, a) {
  let s = await fetch(`https://api.github.com${t}`, {
    ...a,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${e}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(a?.headers ?? {}),
    },
  });
  if (!s.ok)
    throw new Error(
      s.status === 401
        ? 'GitHub rejected the token'
        : s.status === 404
          ? 'Gist not found'
          : `GitHub error ${s.status}`,
    );
  return s.json();
}
async function _k(e) {
  let t = e.backup.gistToken,
    a = {
      description: "Fortune's Weave Companion backup",
      files: {
        [Af]: {
          content: kk(e),
        },
      },
    };
  return e.backup.gistId
    ? (await Ef(t, `/gists/${e.backup.gistId}`, {
        method: 'PATCH',
        body: JSON.stringify(a),
      }),
      e.backup.gistId)
    : (
        await Ef(t, '/gists', {
          method: 'POST',
          body: JSON.stringify({
            ...a,
            public: false,
          }),
        })
      ).id;
}
async function xk(e) {
  let a = (await Ef(e.backup.gistToken, `/gists/${e.backup.gistId}`)).files?.[Af];
  if (!a) throw new Error(`That gist has no ${Af}`);
  let s = a.truncated ? await (await fetch(a.raw_url)).text() : a.content;
  return JSON.parse(s);
}
export function Sk() {
  let {
      user: e,
      update: t,
      profile: a,
      updateProfile: s,
      full: i,
      persisted: r,
      snapshots: n,
      restore: l,
      hidden: c,
    } = useApp(),
    u = (0, useRef)(null),
    [d, o] = (0, useState)(null),
    [m, f] = (0, useState)(false),
    g = Object.values(c).reduce((v, w) => v + w, 0),
    y = (v, w) =>
      w === 1
        ? (i.routes.find((A) => A.id === v)?.chapters.map((A) => `${A.n}. ${A.name}`) ?? [])
        : (i.partRules.parts
            .find((A) => A.id === `part${w}`)
            ?.chapters?.map((A, C) => `${C + 1}. ${A}`) ?? []),
    b = (v, w, A) =>
      s((C) => ({
        ...C,
        progress: {
          ...C.progress,
          [v]: {
            part: w,
            chapter: A,
          },
        },
      })),
    h = async (v) => {
      try {
        let w = JSON.parse(await v.text());
        if (!isUserStateBackup(w)) throw new Error("not a Fortune's Weave Companion backup");
        if (!confirm('Replace everything on this device with that backup?')) return;
        (l(
          normalizeUserState({
            ...w,
            backup: {
              ...w.backup,
              gistToken: e.backup.gistToken,
            },
          }),
        ),
          o('Backup restored.'));
      } catch (w) {
        o(`Couldn't restore: ${w.message}.`);
      }
    },
    p = async (v) => {
      (f(true), o(null));
      try {
        if (v === 'push') {
          let w = await _k(e);
          (t((A) => ({
            ...A,
            backup: {
              ...A.backup,
              gistId: w,
              lastGistSyncAt: new Date().toISOString(),
            },
          })),
            o('Pushed to your private gist.'));
        } else {
          let w = await xk(e);
          if (!isUserStateBackup(w)) throw new Error("the gist doesn't hold a backup");
          if (!confirm("Replace this device's data with the gist's copy?")) return;
          (l(
            normalizeUserState({
              ...w,
              backup: {
                ...w.backup,
                gistToken: e.backup.gistToken,
                gistId: e.backup.gistId,
                lastGistSyncAt: new Date().toISOString(),
              },
            }),
          ),
            o('Pulled from your gist.'));
        }
      } catch (w) {
        o(`Sync failed: ${w.message}.`);
      } finally {
        f(false);
      }
    };
  return (
    <>
      <Comp_ve
        title="Playthrough and backup"
        sub="Each playthrough keeps its own progress, pinned class paths and spoiler level. Your data stays on this device unless you export or sync it."
      />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-10">
        <div className="min-w-0">
          <Section
            title="Playthroughs"
            aside={
              <Comp_ge
                onClick={() => {
                  let v = createProfile(`Run ${e.profiles.length + 1}`, a.route);
                  t((w) => ({
                    ...w,
                    profiles: [...w.profiles, v],
                    activeProfileId: v.id,
                  }));
                }}
              >
                New playthrough
              </Comp_ge>
            }
          >
            <ul className="space-y-2">
              {e.profiles.map((v) => (
                <li
                  className={classNames(
                    'flex items-center justify-between gap-3 rounded-md border px-3 py-2',
                    v.id === a.id ? 'border-ink bg-cloth' : 'border-thread',
                  )}
                  key={v.id}
                >
                  <button
                    type="button"
                    className="text-left"
                    onClick={() =>
                      t((w) => ({
                        ...w,
                        activeProfileId: v.id,
                      }))
                    }
                  >
                    <span className="font-medium">{v.name}</span>{' '}
                    <span className="text-sm text-ink-soft">
                      {ROUTE_NAMES[v.route]}
                      {', '}
                      {v.difficulty === 'hard'
                        ? 'Hard'
                        : v.difficulty === 'normal'
                          ? 'Normal'
                          : 'Maddening'}
                      {', '}
                      {v.mode === 'classic' ? 'Classic' : 'Casual'}
                    </span>
                  </button>
                  {v.id === a.id ? (
                    <Badge tone="moss">Active</Badge>
                  ) : (
                    <button
                      type="button"
                      className="text-sm text-ink-faint underline"
                      onClick={() =>
                        confirm(`Delete ${v.name}?`) &&
                        t((w) => ({
                          ...w,
                          profiles: w.profiles.filter((A) => A.id !== v.id),
                        }))
                      }
                    >
                      Delete
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="This playthrough">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block text-sm text-ink-soft">
                Name
                <TextInput
                  value={a.name}
                  onChange={(v) =>
                    s((w) => ({
                      ...w,
                      name: v.target.value,
                    }))
                  }
                  className="mt-1 block w-full"
                />
              </label>
              <SelectField
                label="Playing as"
                value={a.route}
                onChange={(v) => s((w) => switchRoute(w, v))}
              >
                {ROUTE_IDS.map((v) => (
                  <option value={v} key={v}>
                    {ROUTE_NAMES[v]}
                  </option>
                ))}
              </SelectField>
              <div className="flex items-center gap-2 text-sm text-ink-soft">
                Difficulty
                <SegmentedControl
                  label="Difficulty"
                  value={a.difficulty}
                  onChange={(v) =>
                    s((w) => ({
                      ...w,
                      difficulty: v,
                    }))
                  }
                  options={i.meta.difficulties.map((v) => ({
                    value: v.id,
                    label: v.name,
                    disabled: !v.available,
                  }))}
                />
              </div>
              <div className="flex items-center gap-2 text-sm text-ink-soft">
                Mode
                <SegmentedControl
                  label="Mode"
                  value={a.mode}
                  onChange={(v) =>
                    s((w) => ({
                      ...w,
                      mode: v,
                    }))
                  }
                  options={[
                    {
                      value: 'classic',
                      label: 'Classic',
                    },
                    {
                      value: 'casual',
                      label: 'Casual',
                    },
                  ]}
                />
              </div>
            </div>
            <h3 className="mt-6 mb-2 font-display text-lg">Progress per route</h3>
            <p className="mb-3 text-sm text-ink-soft">
              The spoiler shield hides anything past the furthest point you've reached. Part III
              combines recruits from every finished Part I route.
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-soft">
                  <th className="py-1 font-medium">Route</th>
                  <th className="py-1 font-medium">Part</th>
                  <th className="py-1 font-medium">Chapter</th>
                  <th className="py-1 font-medium">Part I finished</th>
                </tr>
              </thead>
              <tbody>
                {ROUTE_IDS.map((v) => {
                  let w = a.progress[v],
                    A = w ? y(v, w.part) : [];
                  return (
                    <tr className="border-t border-thread/60" key={v}>
                      <td className="py-2 font-medium">{ROUTE_NAMES[v]}</td>
                      <td className="py-2">
                        <select
                          aria-label={`${ROUTE_NAMES[v]} part`}
                          value={w?.part ?? 0}
                          onChange={(C) => {
                            let B = Number(C.target.value);
                            B
                              ? b(v, B, 1)
                              : s((L) => {
                                  let S = {
                                    ...L.progress,
                                  };
                                  return (
                                    delete S[v],
                                    {
                                      ...L,
                                      progress: S,
                                    }
                                  );
                                });
                          }}
                          className="rounded border border-thread bg-cloth px-2 py-1"
                        >
                          <option value={0}>Not started</option>
                          <option value={1}>Part I</option>
                          <option value={2}>Part II: War</option>
                          <option value={3}>Part III: Salvation</option>
                        </select>
                      </td>
                      <td className="py-2">
                        {w && (
                          <select
                            aria-label={`${ROUTE_NAMES[v]} chapter`}
                            value={w.chapter}
                            onChange={(C) => b(v, w.part, Number(C.target.value))}
                            className="max-w-[18rem] rounded border border-thread bg-cloth px-2 py-1"
                          >
                            {(A.length ? A : ['1']).map((C, B) => (
                              <option value={B + 1} key={B}>
                                {C}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="py-2">
                        <input
                          type="checkbox"
                          aria-label={`${ROUTE_NAMES[v]} Part I finished`}
                          checked={a.finishedRoutes.includes(v)}
                          onChange={(C) =>
                            s((B) => ({
                              ...B,
                              finishedRoutes: C.target.checked
                                ? [...B.finishedRoutes, v]
                                : B.finishedRoutes.filter((L) => L !== v),
                            }))
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <label className="mt-4 block text-sm text-ink-soft">
              Playthrough notes
              <textarea
                value={a.notes}
                onChange={(v) =>
                  s((w) => ({
                    ...w,
                    notes: v.target.value,
                  }))
                }
                rows={3}
                className="mt-1 w-full rounded-md border border-thread bg-cloth px-3 py-2 text-ink"
              />
            </label>
          </Section>
        </div>
        <aside className="min-w-0">
          <Section title="Display">
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-soft">Spoiler shield</span>
                <SegmentedControl
                  label="Spoiler shield"
                  value={e.settings.spoilerMode}
                  onChange={(v) =>
                    t((w) => ({
                      ...w,
                      settings: {
                        ...w.settings,
                        spoilerMode: v,
                      },
                    }))
                  }
                  options={[
                    {
                      value: 'progress',
                      label: 'On',
                    },
                    {
                      value: 'all',
                      label: 'Off',
                    },
                  ]}
                />
              </div>
              <p className="text-ink-faint">
                {e.settings.spoilerMode === 'all'
                  ? 'Showing everything, including Part II and III.'
                  : `${g} entries hidden past your progress.`}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-soft">Theme</span>
                <SegmentedControl
                  label="Theme"
                  value={e.settings.theme}
                  onChange={(v) =>
                    t((w) => ({
                      ...w,
                      settings: {
                        ...w.settings,
                        theme: v,
                        themeChosen: true,
                      },
                    }))
                  }
                  options={[
                    {
                      value: 'system',
                      label: 'System',
                    },
                    {
                      value: 'light',
                      label: 'Light',
                    },
                    {
                      value: 'dark',
                      label: 'Dark',
                    },
                  ]}
                />
              </div>
              <label className="flex items-center justify-between gap-2">
                <span className="text-ink-soft">Portraits (Fire Emblem Wiki)</span>
                <input
                  type="checkbox"
                  checked={e.settings.portraits}
                  onChange={(v) =>
                    t((w) => ({
                      ...w,
                      settings: {
                        ...w.settings,
                        portraits: v.target.checked,
                      },
                    }))
                  }
                />
              </label>
            </div>
          </Section>
          <Section title="Backup">
            <p className="text-sm text-ink-soft">
              {'Last exported: '}
              {e.backup.lastExportAt
                ? new Date(e.backup.lastExportAt).toLocaleDateString()
                : 'never'}
              .{' '}
              {r === true
                ? "This browser won't clear your data on its own."
                : r === false
                  ? 'This browser may clear stored data under pressure, so export regularly.'
                  : ''}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Comp_ge
                tone="primary"
                onClick={() => {
                  (yk(e),
                    t((v) => ({
                      ...v,
                      backup: {
                        ...v.backup,
                        lastExportAt: new Date().toISOString(),
                      },
                    })));
                }}
              >
                Export backup
              </Comp_ge>
              <Comp_ge onClick={() => u.current?.click()}>Restore from file</Comp_ge>
              <input
                ref={u}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(v) => v.target.files?.[0] && h(v.target.files[0])}
              />
            </div>
            {n.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-ink-soft">Weekly snapshots kept in this browser:</p>
                <ul className="mt-1 space-y-1 text-sm">
                  {n.map((v) => (
                    <li className="flex justify-between" key={v.at}>
                      <span>{new Date(v.at).toLocaleString()}</span>
                      <button
                        type="button"
                        className="text-woad underline"
                        onClick={() =>
                          confirm('Restore this snapshot? Current data will be replaced.') &&
                          l(v.data)
                        }
                      >
                        Restore
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>
          <Section title="Sync with a private gist">
            <p className="text-sm text-ink-soft">
              Optional. Paste a GitHub token with only the “gist” scope; it's stored on this device
              and never included in backups.
            </p>
            <TextInput
              type="password"
              value={e.backup.gistToken ?? ''}
              onChange={(v) =>
                t((w) => ({
                  ...w,
                  backup: {
                    ...w.backup,
                    gistToken: v.target.value || null,
                  },
                }))
              }
              placeholder="GitHub token"
              aria-label="GitHub token"
              className="mt-2 w-full"
            />
            <TextInput
              value={e.backup.gistId ?? ''}
              onChange={(v) =>
                t((w) => ({
                  ...w,
                  backup: {
                    ...w.backup,
                    gistId: v.target.value.trim() || null,
                  },
                }))
              }
              placeholder="Gist id (blank creates one on first push)"
              aria-label="Gist id"
              className="mt-2 w-full"
            />
            <div className="mt-2 flex gap-2">
              <Comp_ge disabled={!e.backup.gistToken || m} onClick={() => p('push')}>
                Push
              </Comp_ge>
              <Comp_ge
                disabled={!e.backup.gistToken || !e.backup.gistId || m}
                onClick={() => p('pull')}
              >
                Pull
              </Comp_ge>
            </div>
            {e.backup.lastGistSyncAt && (
              <p className="mt-1 text-xs text-ink-faint">
                {'Last synced '}
                {new Date(e.backup.lastGistSyncAt).toLocaleString()}
              </p>
            )}
          </Section>
          {d && <p className="mt-4 rounded-md bg-woad-soft px-3 py-2 text-sm">{d}</p>}
        </aside>
      </div>
    </>
  );
}
