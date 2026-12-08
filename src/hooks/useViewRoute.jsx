import { ct } from '../lib/router';
import { Ea } from '../lib/userState';
import { I } from '../state/AppProvider';
export function Na() {
  let { profile: e } = I(),
    { query: t } = ct(),
    a = t.get('route');
  return a && Ea.includes(a) ? a : e.route;
}
