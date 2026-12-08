/** Stacked horizontal bar for a growth rate split into character, class and mount parts. */
import { Value } from './Value';

interface GrowthBarProps {
  /** The character's personal growth; unknown renders a dash. */
  base: number | null | undefined;
  /** Growth added (or removed, if negative) by the class. */
  cls?: number | null;
  /** Growth added by the mount. */
  mount?: number | null;
  total: number;
  /** Marks the total as a lower bound ("+") because some parts are unknown. */
  partial?: boolean;
}

const toPercent = (value: number) => `${Math.max(0, Math.min(100, value))}%`;

/** Draws base (woad), class bonus (weld) and mount bonus (moss) segments, then the total. */
export function GrowthBar({ base, cls, mount, total, partial }: GrowthBarProps) {
  if (base == null) return <Value v={null} />;
  const classGrowth = cls ?? 0;
  const mountGrowth = mount ?? 0;
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-cloth-2" aria-hidden>
        <div
          className="absolute inset-y-0 left-0 bg-woad"
          style={{
            // A class penalty shortens the base segment.
            width: toPercent(Math.min(base, base + classGrowth)),
          }}
        />
        {classGrowth > 0 && (
          <div
            className="absolute inset-y-0 bg-weld"
            style={{
              left: toPercent(base),
              width: toPercent(classGrowth),
            }}
          />
        )}
        {mountGrowth > 0 && (
          <div
            className="absolute inset-y-0 bg-moss"
            style={{
              left: toPercent(base + Math.max(0, classGrowth)),
              width: toPercent(mountGrowth),
            }}
          />
        )}
      </div>
      <span className="w-12 text-right tabular text-sm">
        {total}%{partial ? '+' : ''}
      </span>
    </div>
  );
}
