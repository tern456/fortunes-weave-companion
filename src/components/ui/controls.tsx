/** Form controls: buttons, text inputs, labelled selects and segmented radio groups. */
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

import { classNames } from '../../lib/format';

export type ButtonTone = 'plain' | 'primary' | 'danger';

const BUTTON_TONE_CLASSES: Record<ButtonTone, string> = {
  plain: 'border border-thread bg-cloth text-ink hover:bg-cloth-2',
  primary: 'bg-ink text-cloth hover:opacity-90',
  danger: 'border border-madder text-madder hover:bg-madder-soft',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
}

/** A styled `<button>` (defaults to `type="button"`); other props pass through. */
export function Button({ children, tone = 'plain', className, ...buttonProps }: ButtonProps) {
  return (
    <button
      type="button"
      {...buttonProps}
      className={classNames(
        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm disabled:opacity-40',
        BUTTON_TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </button>
  );
}

/** A styled `<input>`; all props pass through and `className` is appended. */
export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={classNames(
        'rounded-md border border-thread bg-cloth px-3 py-1.5 text-sm text-ink placeholder:text-ink-faint',
        props.className,
      )}
    />
  );
}

interface SelectFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** The `<option>` elements. */
  children?: ReactNode;
  label: ReactNode;
  className?: string;
}

/** A `<select>` with an inline label. */
export function SelectField({ value, onChange, children, label, className }: SelectFieldProps) {
  return (
    <label
      className={classNames('inline-flex items-center gap-2 text-sm text-ink-soft', className)}
    >
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-thread bg-cloth px-2 py-1 text-ink"
      >
        {children}
      </select>
    </label>
  );
}

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
  title?: string;
}

interface SegmentedControlProps<T extends string | number> {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  /** Accessible name of the radio group. */
  label?: string;
}

/** A row of mutually exclusive buttons acting as a radio group. */
export function SegmentedControl<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-lg border border-thread bg-cloth p-0.5"
    >
      {options.map((option) => (
        <button
          type="button"
          role="radio"
          aria-checked={value === option.value}
          disabled={option.disabled}
          title={option.title}
          onClick={() => onChange(option.value)}
          className={classNames(
            'rounded-md px-3 py-1 text-sm',
            value === option.value ? 'bg-ink text-cloth' : 'text-ink-soft hover:text-ink',
            option.disabled && 'cursor-not-allowed opacity-40 hover:text-ink-soft',
          )}
          key={option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
