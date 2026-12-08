/** Sortable data table with clickable, selectable rows. */
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { classNames } from '../../lib/format';
import { Value } from './Value';
import type { MaybeValue } from './Value';

export interface DataTableColumn<Row> {
  key: string;
  label: ReactNode;
  /** Header tooltip. */
  title?: string;
  /** The value the column sorts by, also rendered when there is no `render`. */
  value: (row: Row) => MaybeValue;
  render?: (row: Row) => ReactNode;
  align?: 'right';
  /** Extra classes for the column's cells. */
  className?: string;
}

interface DataTableProps<Row> {
  rows: Row[];
  columns: DataTableColumn<Row>[];
  rowKey: (row: Row) => string;
  onRow?: (row: Row) => void;
  /** Key of the column to sort by initially (defaults to the first column). */
  initialSort?: string;
  /** Key of the highlighted row. */
  selected?: string | null;
  /** Shown instead of the table when there are no rows. */
  empty?: ReactNode;
}

interface SortState {
  key: string;
  /** 1 for ascending, -1 for descending. */
  dir: number;
}

/** Missing values always sort last; numbers compare numerically, everything else as text. */
function compareValues(a: MaybeValue, b: MaybeValue, dir: number): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a == 'number' && typeof b == 'number') return (a - b) * dir;
  return String(a).localeCompare(String(b)) * dir;
}

/**
 * A table whose column headers toggle sorting. Clicking a new column sorts numbers
 * descending and text ascending; clicking the same column again reverses it.
 */
export function DataTable<Row>({
  rows,
  columns,
  rowKey,
  onRow,
  initialSort,
  selected,
  empty,
}: DataTableProps<Row>) {
  const [sort, setSort] = useState<SortState>({
    key: initialSort ?? columns[0].key,
    dir: 1,
  });
  const sortedRows = useMemo(() => {
    const sortColumn = columns.find((column) => column.key === sort.key) ?? columns[0];
    return [...rows].sort((a, b) =>
      compareValues(sortColumn.value(a), sortColumn.value(b), sort.dir),
    );
  }, [rows, columns, sort]);
  return rows.length ? (
    <div className="overflow-x-auto rounded-lg border border-thread bg-cloth">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-thread text-left text-ink-soft">
            {columns.map((column) => (
              <th
                scope="col"
                className={classNames(
                  'px-3 py-2 font-medium whitespace-nowrap',
                  column.align === 'right' && 'text-right',
                )}
                title={column.title}
                key={column.key}
              >
                <button
                  type="button"
                  className="inline-flex items-center gap-1 hover:text-ink"
                  onClick={() =>
                    setSort((current) => ({
                      key: column.key,
                      dir:
                        current.key === column.key
                          ? -current.dir
                          : typeof column.value(rows[0]) == 'number'
                            ? -1
                            : 1,
                    }))
                  }
                >
                  {column.label}
                  <span className="text-xs" aria-hidden>
                    {sort.key === column.key ? (sort.dir === 1 ? '▲' : '▼') : ''}
                  </span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => {
            const key = rowKey(row);
            return (
              <tr
                onClick={onRow ? () => onRow(row) : undefined}
                className={classNames(
                  'border-b border-thread/60 last:border-0',
                  onRow && 'cursor-pointer hover:bg-cloth-2',
                  selected === key && 'bg-woad-soft/60',
                )}
                key={key}
              >
                {columns.map((column) => (
                  <td
                    className={classNames(
                      'px-3 py-1.5 align-top',
                      column.align === 'right' && 'text-right tabular',
                      column.className,
                    )}
                    key={column.key}
                  >
                    {column.render ? column.render(row) : <Value v={column.value(row)} />}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <>{empty ?? <p className="py-6 text-ink-soft">Nothing matches these filters.</p>}</>
  );
}
