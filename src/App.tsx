/**
 * App root: state provider, layout, and the switch from hash route to page.
 */
import { AskDatabase } from './components/AskDatabase';
import { Layout } from './components/Layout';
import { PageHeader as EmptyState } from './components/ui';
import { Link, useRoute } from './lib/router';
import { BuilderPage } from './pages/Builder';
import { CalculatorPage } from './pages/Calculator';
import { CalendarPage } from './pages/Calendar';
import { CharacterDetailPage } from './pages/CharacterDetail';
import { CharacterListPage } from './pages/CharacterList';
import { ClassDetailPage } from './pages/ClassDetail';
import { ClassListPage } from './pages/ClassList';
import { ComparePage } from './pages/Compare';
import { DataBrowserPage } from './pages/DataBrowser';
import { DrawPage } from './pages/Draw';
import { ItemsPage } from './pages/Items';
import { MagicPage } from './pages/Magic';
import { MissablesPage } from './pages/Missables';
import { OverviewPage } from './pages/Overview';
import { ProfilePage } from './pages/Profile';
import { QuestsPage } from './pages/Quests';
import { RecruitPage } from './pages/Recruit';
import { RosterPage } from './pages/Roster';
import { StablePage } from './pages/Stable';
import { SupportsPage } from './pages/Supports';
import { TeamPage } from './pages/Team';
import { TierListPage } from './pages/TierList';
import { WeaponsPage } from './pages/Weapons';
import { AppProvider, useApp } from './state/AppProvider';

/** Renders the page for the current hash route (after the saved state has loaded). */
function CurrentPage() {
  const { parts } = useRoute();
  const { ready } = useApp();
  if (!ready) return <p className="text-ink-soft">Loading your data…</p>;
  const [section, sub, detail] = parts;
  switch (section) {
    case undefined:
      return <OverviewPage />;
    case 'characters':
      return sub ? <CharacterDetailPage id={sub} key={sub} /> : <CharacterListPage />;
    case 'compare':
      return <ComparePage />;
    case 'classes':
      return sub ? <ClassDetailPage id={sub} key={sub} /> : <ClassListPage />;
    case 'weapons':
      return <WeaponsPage />;
    case 'magic':
      return <MagicPage tab={sub ?? 'whiteMagic'} />;
    case 'items':
      return <ItemsPage />;
    case 'quests':
      return <QuestsPage />;
    case 'tiers':
      return <TierListPage kind={sub === 'characters' ? 'character' : 'class'} key={sub} />;
    case 'roster':
      return <RosterPage id={sub} key={sub} />;
    case 'recruit':
      return <RecruitPage />;
    case 'draw':
      return <DrawPage />;
    case 'builder':
      return <BuilderPage />;
    case 'team':
      return <TeamPage />;
    case 'calc':
      return <CalculatorPage />;
    case 'supports':
      return <SupportsPage />;
    case 'calendar':
      return <CalendarPage />;
    case 'missables':
      return <MissablesPage />;
    case 'stable':
      return <StablePage />;
    case 'data':
      return <DataBrowserPage type={sub} id={detail} />;
    case 'profile':
      return <ProfilePage />;
    default:
      return (
        <EmptyState
          title="Page not found"
          sub={
            <Link to="/" className="underline">
              Go to the overview
            </Link>
          }
        />
      );
  }
}

/** "Ask the database" (rendered into document.body), given the spoiler-filtered data. */
function AskDatabasePanel() {
  const { data } = useApp();
  return <AskDatabase data={data} />;
}

/** The whole application. */
export function App() {
  return (
    <AppProvider>
      <Layout>
        <CurrentPage />
      </Layout>
      <AskDatabasePanel />
    </AppProvider>
  );
}
