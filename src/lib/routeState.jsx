import { Fl, tf } from './userState';
export function As(e, t) {
  return e.routeState?.[t] ?? tf();
}
export function fn(e, t, a) {
  return As(e, t).roster[a] ?? Fl();
}
export function Vc(e, t, a) {
  return {
    ...e,
    routeState: {
      ...(e.routeState ?? {}),
      [t]: a(As(e, t)),
    },
  };
}
export function o2(e, t, a, s) {
  return Vc(e, t, (i) => ({
    ...i,
    roster: {
      ...i.roster,
      [a]: s(i.roster[a] ?? Fl()),
    },
  }));
}
export var Ft = (e, t, a) => {
  let s = e.includes(t);
  return (a ?? !s) ? (s ? e : [...e, t]) : e.filter((r) => r !== t);
};
export function $c(e, t) {
  return {
    ...e,
    route: t,
    routeChosen: true,
    progress: e.progress[t]
      ? e.progress
      : {
          ...e.progress,
          [t]: {
            part: 1,
            chapter: 1,
          },
        },
  };
}
