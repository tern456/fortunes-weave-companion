/**
 * The app shell: sidebar navigation (a slide-down menu on mobile), the profile summary,
 * the global search palette and the assistant entry point.
 */
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { AskCompanion, useAskCompanionAvailable } from './AskCompanion';
import { classNames } from '../lib/format';
import { ROUTE_NAMES } from '../lib/labels';
import { recordPath, navigate, useRoute, Link } from '../lib/router';
import { rankSearchResults } from '../lib/search';
import { useApp } from '../state/AppProvider';

/** Asks the assistant panel to open. */
const openAssistant = () => window.dispatchEvent(new Event('fw:ask-open'));

interface NavLink {
  to: string;
  label: string;
  /** Route path the link is active for (including sub-paths); `''` is the home page. */
  match: string;
}

const BROWSE_LINKS: NavLink[] = [
  { to: '/', label: 'Overview', match: '' },
  { to: '/characters', label: 'Characters', match: 'characters' },
  { to: '/classes', label: 'Classes', match: 'classes' },
  { to: '/weapons', label: 'Weapons', match: 'weapons' },
  { to: '/magic/whiteMagic', label: 'Magic and arts', match: 'magic' },
  { to: '/items', label: 'Items and mounts', match: 'items' },
  { to: '/quests', label: 'Quests', match: 'quests' },
];

const RANKING_LINKS: NavLink[] = [
  { to: '/tiers/classes', label: 'Class tier list', match: 'tiers/classes' },
  { to: '/tiers/characters', label: 'Character tier list', match: 'tiers/characters' },
];

const PLAYTHROUGH_LINKS: NavLink[] = [
  { to: '/roster', label: 'Roster and Renown', match: 'roster' },
  { to: '/recruit', label: 'Recruitment', match: 'recruit' },
  { to: '/calendar', label: 'Calendar', match: 'calendar' },
  { to: '/missables', label: 'Missables and checklist', match: 'missables' },
  { to: '/supports', label: 'Supports and gifts', match: 'supports' },
  { to: '/stable', label: 'Stable', match: 'stable' },
];

const TOOL_LINKS: NavLink[] = [
  { to: '/builder', label: 'Route team builder', match: 'builder' },
  { to: '/team', label: 'Team analyzer', match: 'team' },
  { to: '/calc', label: 'Damage calculator', match: 'calc' },
  { to: '/draw', label: "Fortune's Draw", match: 'draw' },
];

const PERSONAL_LINKS: NavLink[] = [
  { to: '/data', label: 'Data editor', match: 'data' },
  { to: '/profile', label: 'Playthrough and backup', match: 'profile' },
];

/** How long after the last export the sidebar starts nagging for a backup. */
const BACKUP_REMINDER_MS = 7 * 864e5;

interface ChapterProgress {
  part: number;
  chapter: number;
}

function describeProgress(progress: ChapterProgress | undefined): string {
  if (!progress) return 'not started';
  if (progress.part === 1) return `Part I ch. ${progress.chapter}`;
  if (progress.part === 2) return `Part II ch. ${progress.chapter}`;
  return 'Part III';
}

interface LayoutProps {
  children?: ReactNode;
}

/** Wraps every page in the navigation shell. Ctrl/Cmd+K or "/" opens the search palette. */
export function Layout({ children }: LayoutProps) {
  const route = useRoute();
  const { profile, user, hidden, editProblems } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const assistantAvailable = useAskCompanionAvailable();
  const currentPath = route.parts.join('/');

  useEffect(() => setMenuOpen(false), [route.href]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tagName = (event.target as Element | null)?.tagName ?? '';
      if (
        (event.key === 'k' && (event.metaKey || event.ctrlKey)) ||
        (event.key === '/' && !/input|textarea|select/i.test(tagName))
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const hiddenSpoilerCount = Object.values(hidden).reduce((sum, count) => sum + count, 0);
  const progress = profile.progress[profile.route];
  const backupDue =
    !user.backup.lastExportAt ||
    Date.now() - Date.parse(user.backup.lastExportAt) > BACKUP_REMINDER_MS;

  const renderNavLink = (link: NavLink) => {
    const active =
      link.match === ''
        ? currentPath === ''
        : currentPath === link.match || currentPath.startsWith(link.match + '/');
    return (
      <li key={link.to}>
        <Link
          to={link.to}
          aria-current={active ? 'page' : undefined}
          className={classNames(
            'block rounded-md px-3 py-1.5 text-[15px]',
            active
              ? 'bg-cloth text-ink shadow-[inset_3px_0_0_var(--madder)]'
              : 'text-ink-soft hover:bg-cloth/60 hover:text-ink',
          )}
        >
          {link.label}
        </Link>
      </li>
    );
  };

  return (
    <div className="flex h-full flex-col md:flex-row">
      <div className="weave flex items-center justify-between gap-3 px-4 py-3 text-white md:hidden">
        <Link to="/" className="font-display text-xl leading-none">
          Fortune's Weave
        </Link>
        <span className="flex gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="rounded-md border border-white/30 px-3 py-1 text-sm"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            className="rounded-md border border-white/30 px-3 py-1 text-sm"
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </span>
      </div>
      <aside
        className={classNames(
          menuOpen ? 'fixed inset-x-0 top-[52px] bottom-0 z-40 flex' : 'hidden',
          'w-full shrink-0 flex-col border-r border-thread bg-bg md:static md:flex md:w-60',
        )}
      >
        <div className="weave hidden px-4 pt-5 pb-4 text-white md:block">
          <Link to="/" className="block">
            <span className="block font-display text-[22px] leading-none">Fortune's Weave</span>
            <span className="mt-1 block text-sm text-white/70">Companion</span>
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="mx-3 mt-3 flex items-center justify-between rounded-md border border-thread bg-cloth px-3 py-1.5 text-left text-sm text-ink-faint hover:text-ink"
        >
          <span>Search anything</span>
          <kbd className="rounded border border-thread px-1.5 text-xs">Ctrl K</kbd>
        </button>
        <nav className="mt-3 flex-1 overflow-y-auto px-2 pb-4" aria-label="Main">
          <ul className="space-y-0.5">{BROWSE_LINKS.map(renderNavLink)}</ul>
          <p className="mt-5 mb-1 px-3 text-sm font-display text-ink-faint">Playthrough</p>
          <ul className="space-y-0.5">{PLAYTHROUGH_LINKS.map(renderNavLink)}</ul>
          <p className="mt-5 mb-1 px-3 text-sm font-display text-ink-faint">Tools</p>
          <ul className="space-y-0.5">
            {assistantAvailable && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openAssistant();
                  }}
                  className="block w-full rounded-md px-3 py-1.5 text-left text-[15px] text-ink-soft hover:bg-cloth/60 hover:text-ink"
                >
                  {'Ask the Companion '}
                  <span className="text-xs text-ink-faint">Ctrl+J</span>
                </button>
              </li>
            )}
            {TOOL_LINKS.map(renderNavLink)}
          </ul>
          <p className="mt-5 mb-1 px-3 text-sm font-display text-ink-faint">Rankings</p>
          <ul className="space-y-0.5">{RANKING_LINKS.map(renderNavLink)}</ul>
          <p className="mt-5 mb-1 px-3 text-sm font-display text-ink-faint">Yours</p>
          <ul className="space-y-0.5">{PERSONAL_LINKS.map(renderNavLink)}</ul>
        </nav>
        <Link
          to="/profile"
          className="block border-t border-thread px-4 py-3 text-sm hover:bg-cloth/60"
        >
          <span className="block font-medium text-ink">{profile.name}</span>
          <span className="block text-ink-soft">
            {ROUTE_NAMES[profile.route]}
            {"'s Path, "}
            {describeProgress(progress)}
          </span>
          <span className="mt-0.5 block text-ink-faint">
            {user.settings.spoilerMode === 'all'
              ? 'Spoiler shield off'
              : hiddenSpoilerCount
                ? `${hiddenSpoilerCount} spoilers hidden`
                : 'Spoiler shield on'}
          </span>
          {backupDue && <span className="mt-1 block text-weld">Backup due — export from here</span>}
          {editProblems.length > 0 && (
            <span className="mt-1 block text-madder">
              {editProblems.length}
              {' data edit(s) failed checks'}
            </span>
          )}
        </Link>
      </aside>
      <main id="main" className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1280px] px-4 py-6 md:px-10 md:py-8">{children}</div>
      </main>
      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
      <AskCompanion />
    </div>
  );
}

const MAX_SEARCH_RESULTS = 14;

type SearchResult = ReturnType<typeof rankSearchResults>[number];

interface SearchPaletteProps {
  onClose: () => void;
}

/** Modal search over the spoiler-filtered search index, with arrow-key selection. */
function SearchPalette({ onClose }: SearchPaletteProps) {
  const { searchIndex } = useApp();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = rankSearchResults(searchIndex, query, MAX_SEARCH_RESULTS);

  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => setActiveIndex(0), [query]);

  const openResult = (result: SearchResult) => {
    navigate(recordPath(result.doc.type, result.doc.id));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 pt-[12vh]"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-[560px] max-w-[92vw] overflow-hidden rounded-xl border border-thread bg-cloth shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onClose();
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActiveIndex((index) => Math.min(results.length - 1, index + 1));
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActiveIndex((index) => Math.max(0, index - 1));
            }
            if (event.key === 'Enter' && results[activeIndex]) openResult(results[activeIndex]);
          }}
          placeholder="A unit, class, weapon, spell, art, quest… (Faith and Lances work too)"
          className="w-full border-b border-thread bg-transparent px-4 py-3 text-lg text-ink outline-none placeholder:text-ink-faint"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="palette-results"
        />
        <ul id="palette-results" role="listbox" className="max-h-[55vh] overflow-y-auto py-1">
          {query && !results.length && (
            <li className="px-4 py-3 text-ink-soft">
              No match for “{query}”. Spoiler-hidden entries don't appear here.
            </li>
          )}
          {results.map((result, index) => (
            <li
              role="option"
              aria-selected={index === activeIndex}
              key={result.doc.type + result.doc.id}
            >
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => openResult(result)}
                className={classNames(
                  'flex w-full items-baseline justify-between gap-4 px-4 py-2 text-left',
                  index === activeIndex && 'bg-woad-soft',
                )}
              >
                <span className="text-ink">
                  {result.doc.name}
                  {result.matched !== result.doc.name && (
                    <span className="ml-2 text-sm text-ink-faint">matched “{result.matched}”</span>
                  )}
                </span>
                <span className="text-sm text-ink-soft">{result.doc.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
