/**
 * Helpers for editing schema-less JSON records: blank copies of template values and lookups of
 * the value other records hold at the same path, used to decide which input a field gets.
 */

/** A record or nested object being edited. */
export type JsonObject = Record<string, unknown>;

/** Path of a nested value: object keys and array indexes. */
export type JsonPath = (string | number)[];

/**
 * A blank value shaped like `value`: arrays become empty, objects keep their keys with blank
 * values, booleans become `false` and everything else `null`.
 */
export function blankLike(value: unknown): unknown {
  if (Array.isArray(value)) return [];
  if (value && typeof value == 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, field]) => [key, blankLike(field)]));
  }
  if (typeof value == 'boolean') return false;
  return null;
}

/**
 * The first non-null value found at `path` in any of `templates`. Array indexes in the path
 * always read the first element, so every entry of an array shares one template.
 */
export function findTemplateValue(templates: readonly unknown[], path: JsonPath): unknown {
  for (const template of templates) {
    let value: unknown = template;
    for (const segment of path) {
      if (value == null || typeof value != 'object') {
        value = undefined;
        break;
      }
      value = (value as Record<string | number, unknown>)[typeof segment == 'number' ? 0 : segment];
    }
    if (value != null) return value;
  }
}

/** Objects, arrays and long strings get a full-width row instead of a grid cell. */
export function isWideField(value: unknown, template: unknown): boolean {
  const sample = value ?? template;
  return (
    (sample != null && typeof sample == 'object') || (typeof value == 'string' && value.length > 80)
  );
}
