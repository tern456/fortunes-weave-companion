var jx = 'fortunes-weave-companion';
var _c = null;
var Xm = new Map();
function Sl() {
  return (
    _c ||
    ((_c = new Promise((e) => {
      try {
        if (typeof indexedDB > 'u') return e(null);
        let t = indexedDB.open(jx, 1);
        ((t.onupgradeneeded = () => t.result.createObjectStore('kv')),
          (t.onsuccess = () => e(t.result)),
          (t.onerror = () => e(null)),
          (t.onblocked = () => e(null)));
      } catch {
        e(null);
      }
    })),
    _c)
  );
}
function ef(e, t) {
  return Sl().then(
    (a) =>
      new Promise((s) => {
        if (!a) return s(void 0);
        try {
          let i = t(a.transaction('kv', e).objectStore('kv'));
          ((i.onsuccess = () => s(i.result)), (i.onerror = () => s(void 0)));
        } catch {
          s(void 0);
        }
      }),
  );
}
export var nn = {
  async get(e) {
    return (await Sl()) ? ef('readonly', (a) => a.get(e)) : Xm.get(e);
  },
  async set(e, t) {
    if (!(await Sl())) {
      Xm.set(e, t);
      return;
    }
    await ef('readwrite', (s) => s.put(t, e));
  },
  async del(e) {
    if (!(await Sl())) {
      Xm.delete(e);
      return;
    }
    await ef('readwrite', (a) => a.delete(e));
  },
  async persistent() {
    return (await Sl()) != null;
  },
};
export async function mw() {
  try {
    return navigator.storage?.persist
      ? (await navigator.storage.persisted())
        ? true
        : await navigator.storage.persist()
      : null;
  } catch {
    return null;
  }
}
