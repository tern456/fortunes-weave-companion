/** Small pill-shaped labels: tone badges and circular tier letters. */
import type { ReactNode } from 'react';

import { classNames } from '../../lib/format';
import { TIER_STYLES } from '../../lib/labels';

export type BadgeTone = 'plain' | 'madder' | 'weld' | 'woad' | 'moss' | 'warn';

const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  plain: 'bg-cloth-2 text-ink-soft',
  madder: 'bg-madder-soft text-madder',
  weld: 'bg-weld-soft text-weld',
  woad: 'bg-woad-soft text-woad',
  moss: 'bg-moss-soft text-moss',
  warn: 'bg-weld-soft text-weld',
};

interface BadgeProps {
  children?: ReactNode;
  tone?: BadgeTone;
  title?: string;
}

/** A rounded, colour-toned label pill. */
export function Badge({ children, tone = 'plain', title }: BadgeProps) {
  return (
    <span
      title={title}
      className={classNames(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        BADGE_TONE_CLASSES[tone],
      )}
    >
      {children}
    </span>
  );
}

/** A tier letter that has a colour scheme. */
export type Tier = keyof typeof TIER_STYLES;

export type TierBadgeSize = 'sm' | 'md' | 'lg';

interface TierBadgeProps {
  /** The tier to show; a missing tier renders a dashed "?" circle. */
  tier: Tier | null | undefined;
  title?: string;
  size?: TierBadgeSize;
}

/** A circular tier letter coloured by tier, or a dashed "?" when unranked. */
export function TierBadge({ tier, title, size = 'md' }: TierBadgeProps) {
  const sizeClasses =
    size === 'lg' ? 'w-11 h-11 text-2xl' : size === 'sm' ? 'w-6 h-6 text-sm' : 'w-8 h-8 text-lg';
  if (!tier)
    return (
      <span
        title={title ?? 'Unranked'}
        className={classNames(
          sizeClasses,
          'inline-grid place-items-center rounded-full border border-dashed border-thread text-ink-faint font-display',
        )}
      >
        ?
      </span>
    );
  const colors = TIER_STYLES[tier];
  return (
    <span
      title={title}
      className={classNames(
        sizeClasses,
        colors.bg,
        colors.fg,
        'inline-grid place-items-center rounded-full font-display leading-none',
      )}
    >
      {tier}
    </span>
  );
}
