/** Inline display of a possibly-unknown value, with a dash placeholder when it is missing. */

/** A value that may not be known yet; `null`, `undefined` and `''` all count as unknown. */
export type MaybeValue = string | number | null | undefined;

interface ValueProps {
  v: MaybeValue;
  /** Appended after a known value, e.g. `%`. */
  suffix?: string;
}

/** Renders `v` in tabular figures, or a faint dash titled "Not known yet" when it is missing. */
export function Value({ v: value, suffix = '' }: ValueProps) {
  return value == null || value === '' ? (
    <span className="text-ink-faint" title="Not known yet">
      –
    </span>
  ) : (
    <span className="tabular">
      {value}
      {suffix}
    </span>
  );
}
