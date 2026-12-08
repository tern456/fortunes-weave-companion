/** The middle column of the data editor: a filterable list of a collection's records. */
import { useState } from 'react';

import { Badge, Button, TextInput } from '../../components/ui';
import type { GameRecord } from '../../data/types';
import { classNames } from '../../lib/format';
import { Link, navigate } from '../../lib/router';

interface RecordListProps {
  /** Collection key. */
  type: string;
  list: GameRecord[];
  /** Id of the open record. */
  selected: string | undefined;
  /** The user's edits to this collection: record id -> record, or `null` when deleted. */
  edited: Record<string, unknown>;
}

/**
 * Records sorted by name, tagged when edited or verified, followed by struck-through ids of
 * records the user deleted.
 */
export function RecordList({ type, list, selected, edited }: RecordListProps) {
  const [filter, setFilter] = useState('');
  const records = list
    .filter(
      (record) =>
        !filter || `${record.name ?? ''} ${record.id}`.toLowerCase().includes(filter.toLowerCase()),
    )
    .sort((a, b) => String(a.name ?? a.id).localeCompare(String(b.name ?? b.id)));
  return (
    <div>
      <div className="flex gap-2">
        <TextInput
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter"
          aria-label="Filter records"
          className="min-w-0 flex-1"
        />
        <Button onClick={() => navigate(`/data/${type}/new`)}>New</Button>
      </div>
      <ul className="mt-2 max-h-[70vh] overflow-y-auto rounded-md border border-thread bg-cloth">
        {records.map((record) => (
          <li key={record.id}>
            <Link
              to={`/data/${type}/${record.id}`}
              className={classNames(
                'flex items-center justify-between gap-2 px-3 py-1.5 text-sm',
                record.id === selected ? 'bg-woad-soft' : 'hover:bg-cloth-2',
              )}
            >
              <span className="truncate">{String(record.name ?? record.id)}</span>
              <span className="flex shrink-0 gap-1">
                {record.id in edited && <Badge tone="weld">edited</Badge>}
                {record.verified === true && <Badge tone="moss">checked</Badge>}
              </span>
            </Link>
          </li>
        ))}
        {Object.entries(edited)
          .filter(([id, edit]) => edit === null && !list.some((record) => record.id === id))
          .map(([id]) => (
            <li className="px-3 py-1.5 text-sm text-ink-faint line-through" key={id}>
              {id}
            </li>
          ))}
      </ul>
    </div>
  );
}
