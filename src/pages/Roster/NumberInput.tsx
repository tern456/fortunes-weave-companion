/** A compact clamped number box used throughout the roster pages. */
import { classNames } from '../../lib/format';

interface NumberInputProps {
  value: number | null;
  /** Called with the clamped number, or `null` when the box is cleared. */
  onChange: (value: number | null) => void;
  label: string;
  min?: number;
  max?: number;
  /** Replaces the default width and padding classes. */
  className?: string;
}

/** A number `<input>` that clamps to `[min, max]` and treats an empty box as `null`. */
export function NumberInput({
  value,
  onChange,
  label,
  min = 0,
  max = 99,
  className,
}: NumberInputProps) {
  return (
    <input
      type="number"
      aria-label={label}
      min={min}
      max={max}
      value={value ?? ''}
      onChange={(event) =>
        onChange(
          event.target.value === ''
            ? null
            : Math.max(min, Math.min(max, Number(event.target.value))),
        )
      }
      className={classNames(
        'rounded-md border border-thread bg-cloth py-1 text-sm tabular text-ink',
        className ?? 'w-16 px-2 text-right',
      )}
    />
  );
}
