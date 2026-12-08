/** Links to records inside the app and to external sources. */
import type { ReactNode } from 'react';

import { classNames, formatSourceUrl } from '../../lib/format';
import { Link } from '../../lib/router';

interface SourceLinksProps {
  sources: string[];
}

/** A list of external source URLs, labelled with a readable form of each URL. */
export function SourceLinks({ sources }: SourceLinksProps) {
  return sources.length ? (
    <ul className="space-y-1 text-sm">
      {sources.map((url) => (
        <li className="truncate" key={url}>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="text-woad underline decoration-thread underline-offset-2 hover:decoration-woad"
          >
            {formatSourceUrl(url)}
          </a>
        </li>
      ))}
    </ul>
  ) : null;
}

interface RecordLinkProps {
  /** `'character'` links to the character page; anything else to the class page. */
  type: 'character' | 'class';
  id: string;
  children?: ReactNode;
  className?: string;
}

/** An underlined in-app link to a character or class page. */
export function RecordLink({ type, id, children, className }: RecordLinkProps) {
  return (
    <Link
      to={type === 'character' ? `/characters/${id}` : `/classes/${id}`}
      className={classNames(
        'text-ink underline decoration-thread underline-offset-2 hover:decoration-madder',
        className,
      )}
    >
      {children}
    </Link>
  );
}
