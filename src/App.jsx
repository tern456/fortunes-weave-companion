import { Qw } from './components/Layout';
import { ve as Comp_ve } from './components/ui';
import { ct, le as Comp_le } from './lib/router';
import { Ek } from './pages/Builder';
import { Mk } from './pages/Calculator';
import { Pk } from './pages/Calendar';
import { ek as Comp_ek } from './pages/CharacterDetail';
import { Jw } from './pages/CharacterList';
import { ik as Comp_ik } from './pages/ClassDetail';
import { ak as Comp_ak } from './pages/ClassList';
import { rk as Comp_rk } from './pages/Compare';
import { ok as Comp_ok } from './pages/DataBrowser';
import { Jk } from './pages/Draw';
import { pk as Comp_pk } from './pages/Items';
import { bk as Comp_bk } from './pages/Magic';
import { Xk } from './pages/Missables';
import { dk as Comp_dk } from './pages/Overview';
import { Sk } from './pages/Profile';
import { gk as Comp_gk } from './pages/Quests';
import { ny as Comp_ny } from './pages/Recruit';
import { Ok } from './pages/Roster';
import { ay as Comp_ay } from './pages/Stable';
import { sy as Comp_sy } from './pages/Supports';
import { iy as Comp_iy } from './pages/Team';
import { Ak } from './pages/TierList';
import { oy as Comp_oy } from './pages/Weapons';
import { I, ww as Comp_ww } from './state/AppProvider';
function SS() {
  let { parts: e } = ct(),
    { ready: t } = I();
  if (!t) return <p className="text-ink-soft">Loading your data…</p>;
  let [a, s, i] = e;
  switch (a) {
    case undefined:
      return <Comp_dk />;
    case 'characters':
      return s ? <Comp_ek id={s} key={s} /> : <Jw />;
    case 'compare':
      return <Comp_rk />;
    case 'classes':
      return s ? <Comp_ik id={s} key={s} /> : <Comp_ak />;
    case 'weapons':
      return <Comp_oy />;
    case 'magic':
      return <Comp_bk tab={s ?? 'whiteMagic'} />;
    case 'items':
      return <Comp_pk />;
    case 'quests':
      return <Comp_gk />;
    case 'tiers':
      return <Ak kind={s === 'characters' ? 'character' : 'class'} key={s} />;
    case 'roster':
      return <Ok id={s} key={s} />;
    case 'recruit':
      return <Comp_ny />;
    case 'draw':
      return <Jk />;
    case 'builder':
      return <Ek />;
    case 'team':
      return <Comp_iy />;
    case 'calc':
      return <Mk />;
    case 'supports':
      return <Comp_sy />;
    case 'calendar':
      return <Pk />;
    case 'missables':
      return <Xk />;
    case 'stable':
      return <Comp_ay />;
    case 'data':
      return <Comp_ok type={s} id={i} />;
    case 'profile':
      return <Sk />;
    default:
      return (
        <Comp_ve
          title="Page not found"
          sub={
            <Comp_le to="/" className="underline">
              Go to the overview
            </Comp_le>
          }
        />
      );
  }
}
function Comp_cy() {
  return (
    <Comp_ww>
      <Qw>
        <SS />
      </Qw>
    </Comp_ww>
  );
}
export { Comp_cy as cy };
