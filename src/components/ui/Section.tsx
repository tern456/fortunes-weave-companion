/** Page-level structure: the page header and titled sections. */
import type { ReactNode } from 'react';

interface SectionProps {
  title: ReactNode;
  /** Secondary text shown at the right of the section heading. */
  aside?: ReactNode;
  children?: ReactNode;
  id?: string;
}

/** A titled page section with an underlined heading row. */
export function Section({ title, aside, children, id }: SectionProps) {
  return (
    <section id={id} className="mt-8 first:mt-0">
      <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-thread pb-1.5">
        <h2 className="font-display text-xl text-ink">{title}</h2>
        {aside && <div className="text-sm text-ink-soft">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

interface PageHeaderProps {
  title: ReactNode;
  /** Subtitle paragraph under the title. */
  sub?: ReactNode;
  /** Actions shown at the right of the header. */
  children?: ReactNode;
}

/** The page's `h1` with an optional subtitle and action area. */
export function PageHeader({ title, sub, children }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl leading-tight text-ink">{title}</h1>
        {sub && <p className="mt-1 max-w-[70ch] text-ink-soft">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
