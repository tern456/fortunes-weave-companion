/** Small string-formatting helpers shared across the app. */

import type { BlazeArt } from '../data/types';

/** Joins the truthy class names with spaces, e.g. `classNames('a', isActive && 'b')`. */
export const classNames = (...names: unknown[]): string => names.filter(Boolean).join(' ');

/**
 * Shortens a URL for display: host without "www." plus the decoded path, with no trailing
 * slash and underscores shown as spaces. Returns the input unchanged if it isn't a URL.
 */
export function formatSourceUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.replace(/^www\./, '') +
      decodeURIComponent(parsed.pathname).replace(/\/$/, '').replace(/_/g, ' ')
    );
  } catch {
    return url;
  }
}

/** Uppercases the first character. */
export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Describes a Blaze Art's cost, e.g. "2 Blaze, range 1-2", or "Cost unknown". */
export function formatBlazeArtCost(
  art: Pick<BlazeArt, 'blazeCost' | 'requiredGauge' | 'range'>,
): string {
  const parts = [
    art.blazeCost != null ? `${art.blazeCost} Blaze` : null,
    art.requiredGauge != null ? `needs gauge ${art.requiredGauge}` : null,
    art.range ? `range ${art.range}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Cost unknown';
}
