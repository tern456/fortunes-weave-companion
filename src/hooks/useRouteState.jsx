import { useCallback } from 'react';

import { As, Vc, o2 } from '../lib/routeState';
import { Fl } from '../lib/userState';
import { I } from '../state/AppProvider';
export function Tt(e) {
  let { profile: t, updateProfile: a } = I(),
    s = e ?? t.route,
    i = As(t, s),
    r = (0, useCallback)((l) => a((c) => Vc(c, s, l)), [a, s]),
    n = (0, useCallback)((l, c) => a((u) => o2(u, s, l, c)), [a, s]);
  return {
    route: s,
    state: i,
    update: r,
    updateUnit: n,
    unit: (l) => i.roster[l] ?? Fl(),
  };
}
