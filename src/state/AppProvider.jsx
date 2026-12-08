import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { gameData } from '../data/index';

import { applyDataEdits } from '../data/collections';
import { yc } from '../lib/search';
import { cw } from '../lib/spoilers';
import { mw, nn } from '../lib/storage';
import { Zm } from '../lib/tiers';
import { Sc, ln } from '../lib/userState';
var gw = gameData;
var vw = 'user';
var sf = 'snapshots';
var Wx = 168 * 3600 * 1e3;
var Comp_bw = (0, createContext)(null);
function Comp_ww({ children: e }) {
  let [t, a] = (0, useState)(Sc),
    [s, i] = (0, useState)(false),
    [r, n] = (0, useState)(null),
    [l, c] = (0, useState)([]),
    u = (0, useRef)(void 0);
  ((0, useEffect)(() => {
    (async () => {
      let L = await nn.get(vw),
        S = L ? ln(L) : Sc();
      (a(S), c((await nn.get(sf)) ?? []), i(true), n(await mw()));
    })();
  }, []),
    (0, useEffect)(() => {
      s &&
        (window.clearTimeout(u.current),
        (u.current = window.setTimeout(async () => {
          await nn.set(vw, t);
          let L = t.backup.lastSnapshotAt ? Date.parse(t.backup.lastSnapshotAt) : 0;
          if (Date.now() - L > Wx) {
            let S = [
              {
                at: new Date().toISOString(),
                data: t,
              },
              ...((await nn.get(sf)) ?? []),
            ].slice(0, 4);
            (await nn.set(sf, S),
              c(S),
              a((_) => ({
                ..._,
                backup: {
                  ..._.backup,
                  lastSnapshotAt: new Date().toISOString(),
                },
              })));
          }
        }, 300)));
    }, [t, s]),
    (0, useEffect)(() => {
      let L = document.documentElement,
        S = () => {
          let E =
            t.settings.theme === 'dark' ||
            (t.settings.theme === 'system' &&
              window.matchMedia?.('(prefers-color-scheme: dark)').matches);
          L.dataset.theme = E ? 'dark' : 'light';
        };
      S();
      let _ = window.matchMedia?.('(prefers-color-scheme: dark)');
      return (_?.addEventListener?.('change', S), () => _?.removeEventListener?.('change', S));
    }, [t.settings.theme]));
  let d = (0, useCallback)((L) => a((S) => L(S)), []),
    o = t.profiles.find((L) => L.id === t.activeProfileId) ?? t.profiles[0],
    m = (0, useCallback)(
      (L) =>
        a((S) => ({
          ...S,
          profiles: S.profiles.map((_) => (_.id === S.activeProfileId ? L(_) : _)),
        })),
      [],
    ),
    { data: f, problems: g } = (0, useMemo)(() => applyDataEdits(gw, t.dataEdits), [t.dataEdits]),
    y = (0, useMemo)(
      () =>
        t.customSources.length
          ? {
              ...f,
              tierSources: [...f.tierSources, ...t.customSources],
            }
          : f,
      [f, t.customSources],
    ),
    { data: b, hidden: h } = (0, useMemo)(
      () =>
        cw(y, {
          mode: t.settings.spoilerMode,
          progress: o.progress,
        }),
      [y, t.settings.spoilerMode, o.progress],
    ),
    p = {
      difficulty: t.settings.tierDifficulty,
      phase: t.settings.tierPhase,
      patches: y.manifest.patches,
      sourceToggles: t.sourceToggles,
    },
    v = (0, useMemo)(
      () =>
        Zm(
          b.classes.map((L) => L.id),
          y.tierSources,
          {
            ...p,
            kind: 'class',
            overrides: {
              ...y.tierOverrides.classes,
              ...t.overrides.classes,
            },
          },
        ),
      [
        b.classes,
        y,
        t.settings.tierDifficulty,
        t.settings.tierPhase,
        t.sourceToggles,
        t.overrides.classes,
      ],
    ),
    w = (0, useMemo)(
      () =>
        Zm(
          b.characters.map((L) => L.id),
          y.tierSources,
          {
            ...p,
            kind: 'character',
            overrides: {
              ...y.tierOverrides.characters,
              ...t.overrides.characters,
            },
          },
        ),
      [
        b.characters,
        y,
        t.settings.tierDifficulty,
        t.settings.tierPhase,
        t.sourceToggles,
        t.overrides.characters,
      ],
    ),
    A = (0, useMemo)(() => yc(b), [b]),
    C = (0, useCallback)((L) => a(ln(L)), []),
    B = {
      ready: s,
      user: t,
      profile: o,
      update: d,
      updateProfile: m,
      full: y,
      data: b,
      bundled: gw,
      hidden: h,
      editProblems: g,
      classConsensus: v,
      characterConsensus: w,
      searchIndex: A,
      persisted: r,
      snapshots: l,
      restore: C,
    };
  return <Comp_bw.Provider value={B}>{e}</Comp_bw.Provider>;
}
export { Comp_ww as ww };
export function I() {
  let e = (0, useContext)(Comp_bw);
  if (!e) throw new Error('useApp outside provider');
  return e;
}
