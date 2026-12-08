/** A labelled dropdown for a draw rule that takes a value ("Any" clears the rule). */

interface RuleSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** `[value, label]` pairs. */
  options: [string, string][];
}

/** Dropdown row of the rule editor; the empty value means "Any". */
export function RuleSelect({ label, value, onChange, options }: RuleSelectProps) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-thread bg-bg px-2 py-1 text-ink"
      >
        <option value="">Any</option>
        {options.map(([optionValue, optionLabel]) => (
          <option value={optionValue} key={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
