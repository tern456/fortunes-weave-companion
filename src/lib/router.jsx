import { useEffect, useState } from 'react';

function vf() {
  let e = window.location.hash.replace(/^#/, '') || '/',
    [t, a = ''] = e.split('?');
  return {
    parts: t.split('/').filter(Boolean).map(decodeURIComponent),
    query: new URLSearchParams(a),
    href: e,
  };
}
export function ct() {
  let [e, t] = (0, useState)(vf);
  return (
    (0, useEffect)(() => {
      let a = () => {
        (t(vf()),
          document.getElementById('main')?.scrollTo?.({
            top: 0,
          }));
      };
      return (
        window.addEventListener('hashchange', a),
        () => window.removeEventListener('hashchange', a)
      );
    }, []),
    e
  );
}
export function St(e) {
  window.location.hash = e.startsWith('#') ? e : '#' + e;
}
export function Ve(e) {
  let t = vf(),
    a = new URLSearchParams(t.query);
  for (let [i, r] of Object.entries(e)) r == null || r === '' ? a.delete(i) : a.set(i, r);
  let s = a.toString();
  (history.replaceState(
    null,
    '',
    '#/' + t.parts.map(encodeURIComponent).join('/') + (s ? '?' + s : ''),
  ),
    window.dispatchEvent(new HashChangeEvent('hashchange')));
}
function Comp_le({ to: e, onClick: t, ...a }) {
  return (
    <a
      href={'#' + e}
      onClick={(s) => {
        t?.(s);
      }}
      {...a}
    />
  );
}
export { Comp_le as le };
var dn = {
  character: (e) => `/characters/${e}`,
  cls: (e) => `/classes/${e}`,
  weapon: (e) => `/weapons?w=${e}`,
  spell: (e) => `/magic/lookup?id=${e}`,
  art: (e) => `/magic/lookup?id=${e}`,
  item: (e) => `/items?i=${e}`,
  quest: (e) => `/quests?q=${e}`,
  skill: (e) => `/magic/lookup?skill=${e}`,
};
export function Pc(e, t) {
  switch (e) {
    case 'character':
      return dn.character(t);
    case 'class':
      return dn.cls(t);
    case 'weapon':
      return dn.weapon(t);
    case 'spell':
    case 'art':
      return dn.spell(t);
    case 'item':
      return dn.item(t);
    case 'quest':
      return dn.quest(t);
    case 'skill':
      return t === 'whiteMagic' || t === 'blackMagic' ? `/magic/${t}` : `/magic/arts?skill=${t}`;
    default:
      return '/';
  }
}
