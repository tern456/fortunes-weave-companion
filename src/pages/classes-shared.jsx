import { capitalize } from '../lib/format';
import { SKILL_LABELS } from '../lib/labels';
var _2 = {
  red: '#b4383f',
  yellow: '#b8892b',
  green: '#4d7a45',
  blue: '#3a58a8',
  purple: '#7a4c9a',
};
export function Kc({ group: e }) {
  return e ? (
    <span
      title={`${capitalize(e)} group`}
      className="inline-block h-2.5 w-2.5 rounded-full align-middle"
      style={{
        background: _2[e] ?? 'var(--slate)',
      }}
    />
  ) : null;
}
export function sk(e) {
  if (!e.exam) return '\u2014';
  let t = Object.entries(e.exam.skillReqs.allOf).map(([i, r]) => `${SKILL_LABELS[i] ?? i} ${r}`),
    a = Object.entries(e.exam.skillReqs.anyOf).map(([i, r]) => `${SKILL_LABELS[i] ?? i} ${r}`),
    s = [...t, a.length ? `one of ${a.join(' / ')}` : ''].filter(Boolean);
  return s.length ? s.join(', ') : 'No skill requirement';
}
