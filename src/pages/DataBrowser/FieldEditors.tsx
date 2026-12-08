/**
 * Form inputs generated from a record's JSON shape. The input type of each field is picked
 * from its current value, or from the value other records of the collection hold there.
 */
import { useState } from 'react';

import { classNames } from '../../lib/format';
import {
  blankLike,
  findTemplateValue,
  isWideField,
  type JsonObject,
  type JsonPath,
} from './jsonFields';

/** Fields whose missing values are still edited as numbers. */
const NUMERIC_FIELD_PATTERN =
  /^(hp|str|mag|spd|dex|def|res|lck|cha|bld|might|hit|crit|weight|uses|price)$/;

interface FieldProps<T> {
  /** Field name. */
  field: string;
  value: T;
  onChange: (value: unknown) => void;
  /** Other records of the collection, used as shape templates. */
  templates: readonly unknown[];
  path: JsonPath;
}

/** An input for one field: tri-state select, checkbox, number, list, nested object or text. */
function FieldEditor({ field, value, onChange, templates, path }: FieldProps<unknown>) {
  const sample = value ?? findTemplateValue(templates, path);
  const label = <span className="text-sm text-ink-soft">{field}</span>;
  if (typeof sample == 'boolean' && value == null)
    return (
      <label className="flex items-center justify-between gap-2">
        {label}
        <select
          value=""
          onChange={(event) =>
            onChange(event.target.value === '' ? null : event.target.value === 'yes')
          }
          className="rounded border border-thread bg-cloth px-2 py-0.5 text-sm"
        >
          <option value="">Unknown</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </label>
    );
  if (typeof sample == 'boolean')
    return (
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
        />
        {label}
      </label>
    );
  if (typeof sample == 'number' || (sample === undefined && NUMERIC_FIELD_PATTERN.test(field)))
    return (
      <label className="flex items-center justify-between gap-2">
        {label}
        <input
          type="number"
          value={value == null ? '' : String(value)}
          onChange={(event) =>
            onChange(event.target.value === '' ? null : Number(event.target.value))
          }
          placeholder="unknown"
          className="w-24 rounded border border-thread bg-cloth px-2 py-0.5 text-right text-sm tabular"
        />
      </label>
    );
  if (Array.isArray(sample))
    return (
      <ArrayField
        field={field}
        // A non-null value is the sample itself, so it is an array here.
        value={(value ?? []) as unknown[]}
        onChange={onChange}
        templates={templates}
        path={path}
      />
    );
  if (sample && typeof sample == 'object')
    return value == null ? (
      <div className="flex items-center justify-between">
        {label}
        <button
          type="button"
          className="text-sm text-woad underline"
          onClick={() => onChange(blankLike(sample))}
        >
          Add
        </button>
      </div>
    ) : (
      <fieldset className="rounded-md border border-thread/70 px-3 pt-1 pb-3">
        <legend className="px-1 text-sm text-ink-soft">{field}</legend>
        {/* A non-null value is the sample itself, so it is an object here. */}
        <ObjectFields
          value={value as JsonObject}
          onChange={onChange}
          templates={templates}
          path={path}
        />
        <button
          type="button"
          className="mt-2 text-xs text-ink-faint underline"
          onClick={() => onChange(null)}
        >
          {'Mark '}
          {field}
          {' unknown'}
        </button>
      </fieldset>
    );
  const text = value == null ? '' : String(value);
  return (
    <label className="block">
      {label}
      {text.length > 80 || field === 'effect' || field === 'note' || field === 'notes' ? (
        <textarea
          value={text}
          onChange={(event) => onChange(event.target.value === '' ? null : event.target.value)}
          rows={2}
          className="mt-0.5 w-full rounded border border-thread bg-cloth px-2 py-1 text-sm"
        />
      ) : (
        <input
          value={text}
          onChange={(event) =>
            onChange(
              event.target.value === ''
                ? field === 'id' || field === 'name'
                  ? ''
                  : null
                : event.target.value,
            )
          }
          placeholder={field === 'id' ? 'lowercase-slug' : 'unknown'}
          className="mt-0.5 w-full rounded border border-thread bg-cloth px-2 py-1 text-sm"
        />
      )}
    </label>
  );
}

interface ObjectFieldsProps {
  value: JsonObject;
  onChange: (value: JsonObject) => void;
  templates: readonly unknown[];
  path: JsonPath;
  /** The record itself: a two-column grid and no "add field" row. */
  top?: boolean;
}

/**
 * Editors for every field of an object: compact fields in a grid, wide ones (objects, lists,
 * long text) below it, and a row for adding a new field to nested objects.
 */
export function ObjectFields({ value, onChange, templates, path, top }: ObjectFieldsProps) {
  const [newField, setNewField] = useState('');
  const fields = Object.entries(value ?? {});
  const compactFields = fields.filter(
    ([field, fieldValue]) =>
      !isWideField(fieldValue, findTemplateValue(templates, [...path, field])),
  );
  const wideFields = fields.filter(([field, fieldValue]) =>
    isWideField(fieldValue, findTemplateValue(templates, [...path, field])),
  );
  const setField = (field: string, fieldValue: unknown) =>
    onChange({
      ...value,
      [field]: fieldValue,
    });
  return (
    <div className="space-y-3">
      <div
        className={classNames(
          'grid gap-x-6 gap-y-2',
          top ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3',
        )}
      >
        {compactFields.map(([field, fieldValue]) => (
          <FieldEditor
            field={field}
            value={fieldValue}
            onChange={(next) => setField(field, next)}
            templates={templates}
            path={[...path, field]}
            key={field}
          />
        ))}
      </div>
      {wideFields.map(([field, fieldValue]) => (
        <FieldEditor
          field={field}
          value={fieldValue}
          onChange={(next) => setField(field, next)}
          templates={templates}
          path={[...path, field]}
          key={field}
        />
      ))}
      {!top && (
        <div className="flex gap-2 pt-1">
          <input
            value={newField}
            onChange={(event) => setNewField(event.target.value)}
            placeholder="new field"
            aria-label="New field name"
            className="w-32 rounded border border-thread bg-cloth px-2 py-0.5 text-xs"
          />
          <button
            type="button"
            disabled={!newField || newField in value}
            className="text-xs text-woad underline disabled:opacity-40"
            onClick={() => {
              setField(newField, null);
              setNewField('');
            }}
          >
            Add field
          </button>
        </div>
      )}
    </div>
  );
}

/** A list field: a fieldset of object editors, or removable chips for plain values. */
function ArrayField({ field, value, onChange, templates, path }: FieldProps<unknown[]>) {
  const template = findTemplateValue(templates, [...path, 0]);
  const sample = value[0] ?? template;
  const holdsObjects = sample != null && typeof sample == 'object';
  const [draft, setDraft] = useState('');
  return holdsObjects ? (
    <fieldset className="rounded-md border border-thread/70 px-3 pt-1 pb-3">
      <legend className="px-1 text-sm text-ink-soft">
        {field}
        {' ('}
        {value.length})
      </legend>
      <ol className="space-y-2">
        {value.map((entry, index) => (
          <li className="rounded border border-thread/60 p-2" key={index}>
            <ObjectFields
              value={entry as JsonObject}
              onChange={(next) => onChange(value.map((other, i) => (i === index ? next : other)))}
              templates={templates}
              path={[...path, index]}
            />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              className="mt-1 text-xs text-madder underline"
            >
              Remove
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => onChange([...value, blankLike(value[0] ?? template ?? {})])}
        className="mt-2 text-sm text-woad underline"
      >
        Add entry
      </button>
    </fieldset>
  ) : (
    <div>
      <span className="text-sm text-ink-soft">{field}</span>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        {value.map((entry, index) => (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-cloth-2 px-2 py-0.5 text-sm"
            key={index}
          >
            {String(entry)}
            <button
              type="button"
              aria-label={`Remove ${entry}`}
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              className="text-ink-faint hover:text-madder"
            >
              ×
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && draft.trim()) {
              event.preventDefault();
              onChange([...value, typeof template == 'number' ? Number(draft) : draft.trim()]);
              setDraft('');
            }
          }}
          placeholder="add, then Enter"
          className="w-40 rounded border border-thread bg-cloth px-2 py-0.5 text-sm"
        />
      </div>
    </div>
  );
}
