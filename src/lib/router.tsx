/**
 * A tiny hash router: `#/path/segments?query` is parsed into parts and a query string.
 * Also provides navigation helpers, a `Link` component and link builders for records.
 */
import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

/** The current hash location, parsed. */
export interface RouteLocation {
  /** Decoded path segments, e.g. `['characters', 'cai']`. */
  parts: string[];
  query: URLSearchParams;
  /** The raw hash without the leading `#`. */
  href: string;
}

function readLocation(): RouteLocation {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  const [path, search = ''] = hash.split('?');
  return {
    parts: path.split('/').filter(Boolean).map(decodeURIComponent),
    query: new URLSearchParams(search),
    href: hash,
  };
}

/** Subscribes to hash changes and returns the current location. Scrolls `#main` to the top on change. */
export function useRoute(): RouteLocation {
  const [location, setLocation] = useState(readLocation);
  useEffect(() => {
    const handleHashChange = () => {
      setLocation(readLocation());
      document.getElementById('main')?.scrollTo?.({
        top: 0,
      });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);
  return location;
}

/** Navigates to `path` (with or without the leading `#`). */
export function navigate(path: string): void {
  window.location.hash = path.startsWith('#') ? path : '#' + path;
}

/**
 * Sets or removes query parameters of the current route without adding a history entry.
 * `null`, `undefined` and `''` remove the parameter.
 */
export function updateQuery(params: Record<string, string | null | undefined>): void {
  const location = readLocation();
  const query = new URLSearchParams(location.query);
  for (const [key, value] of Object.entries(params)) {
    if (value == null || value === '') query.delete(key);
    else query.set(key, value);
  }
  const search = query.toString();
  history.replaceState(
    null,
    '',
    '#/' + location.parts.map(encodeURIComponent).join('/') + (search ? '?' + search : ''),
  );
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Route path, without the `#`. */
  to: string;
}

/** An anchor pointing at a hash route. */
export function Link({ to, onClick, ...rest }: LinkProps) {
  return (
    <a
      href={'#' + to}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
      }}
      {...rest}
    />
  );
}

const recordPaths = {
  character: (id: string) => `/characters/${id}`,
  cls: (id: string) => `/classes/${id}`,
  weapon: (id: string) => `/weapons?w=${id}`,
  spell: (id: string) => `/magic/lookup?id=${id}`,
  art: (id: string) => `/magic/lookup?id=${id}`,
  item: (id: string) => `/items?i=${id}`,
  quest: (id: string) => `/quests?q=${id}`,
  skill: (id: string) => `/magic/lookup?skill=${id}`,
};

/** The route path that shows the record of the given kind (search-result or reference type). */
export function recordPath(kind: string, id: string): string {
  switch (kind) {
    case 'character':
      return recordPaths.character(id);
    case 'class':
      return recordPaths.cls(id);
    case 'weapon':
      return recordPaths.weapon(id);
    case 'spell':
    case 'art':
      return recordPaths.spell(id);
    case 'item':
      return recordPaths.item(id);
    case 'quest':
      return recordPaths.quest(id);
    case 'skill':
      return id === 'whiteMagic' || id === 'blackMagic'
        ? `/magic/${id}`
        : `/magic/arts?skill=${id}`;
    default:
      return '/';
  }
}
