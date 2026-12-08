export var H = (...e) => e.filter(Boolean).join(' ');
export function bf(e) {
  try {
    let t = new URL(e);
    return (
      t.hostname.replace(/^www\./, '') +
      decodeURIComponent(t.pathname).replace(/\/$/, '').replace(/_/g, ' ')
    );
  } catch {
    return e;
  }
}
export var $e = (e) => e.charAt(0).toUpperCase() + e.slice(1);
export function xf(e) {
  let t = [
    e.blazeCost != null ? `${e.blazeCost} Blaze` : null,
    e.requiredGauge != null ? `needs gauge ${e.requiredGauge}` : null,
    e.range ? `range ${e.range}` : null,
  ].filter(Boolean);
  return t.length ? t.join(', ') : 'Cost unknown';
}
