/** The right column of the data editor: a form (or raw JSON) for one record, saved as a data edit. */
import { useMemo, useState } from 'react';

import { Button } from '../../components/ui';
import type { CollectionDefinition } from '../../data/collections';
import type { GameRecord } from '../../data/types';
import { navigate } from '../../lib/router';
import { useApp } from '../../state/AppProvider';
import { ObjectFields } from './FieldEditors';
import { blankLike, type JsonObject } from './jsonFields';

interface RecordEditorProps {
  collection: CollectionDefinition;
  /** Record id, or `'new'` for a record being added. */
  id: string;
  /** The collection's records, used as templates for a new record and to catch duplicate ids. */
  list: GameRecord[];
  /** The record as bundled with the app, if it exists there. */
  original: GameRecord | undefined;
  /** The record with edits applied; `null` when the user deleted it. */
  current: JsonObject | null | undefined;
}

/**
 * Edits one record. Saving validates it against the collection's schema and stores it in the
 * user's data edits; the record can also be deleted or have its edits undone.
 */
export function RecordEditor({ collection, id, list, original, current }: RecordEditorProps) {
  const type = collection.key;
  const { update, user } = useApp();
  const isNew = id === 'new';
  const initialRecord = useMemo(
    (): JsonObject =>
      !isNew && current
        ? structuredClone(current)
        : {
            ...(blankLike(list[0] ?? {}) as JsonObject),
            id: '',
            name: '',
            sources: [],
            verified: false,
            since: '1.0.0',
          },
    [isNew, current, list],
  );
  const [record, setRecord] = useState<JsonObject>(initialRecord);
  /** Raw JSON text while the raw editor is open, otherwise `null`. */
  const [rawJson, setRawJson] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const hasEdits = !!user.dataEdits[type]?.[id];
  if (!isNew && !current)
    return (
      <p className="text-ink-soft">No record “{id}”. It may be hidden by the spoiler shield.</p>
    );

  const save = () => {
    let candidate: unknown = record;
    if (rawJson != null) {
      try {
        candidate = JSON.parse(rawJson);
      } catch (error) {
        setErrors([`Raw JSON doesn't parse: ${(error as Error).message}`]);
        return;
      }
    }
    const result = collection.schema.safeParse(candidate);
    if (!result.success) {
      setErrors(
        result.error.issues.map((issue) => `${issue.path.join('.') || 'record'}: ${issue.message}`),
      );
      return;
    }
    const savedId = result.data.id;
    if (isNew && list.some((existing) => existing.id === savedId)) {
      setErrors([`An entry with id “${savedId}” already exists.`]);
      return;
    }
    setErrors([]);
    update((state) => ({
      ...state,
      dataEdits: {
        ...state.dataEdits,
        [type]: {
          ...(state.dataEdits[type] ?? {}),
          [savedId]: result.data,
        },
      },
    }));
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1600);
    if (isNew) navigate(`/data/${type}/${savedId}`);
  };

  const undoEdits = () => {
    update((state) => {
      const collectionEdits = {
        ...(state.dataEdits[type] ?? {}),
      };
      delete collectionEdits[id];
      return {
        ...state,
        dataEdits: {
          ...state.dataEdits,
          [type]: collectionEdits,
        },
      };
    });
    if (original) {
      setRecord(structuredClone(original));
    } else {
      navigate(`/data/${type}`);
    }
  };

  const deleteRecord = () => {
    if (
      confirm(
        `Delete ${record.name || id}? You can undo this with "Undo my edits" until you write changes back.`,
      )
    ) {
      update((state) => ({
        ...state,
        dataEdits: {
          ...state.dataEdits,
          [type]: {
            ...(state.dataEdits[type] ?? {}),
            [id]: null,
          },
        },
      }));
      navigate(`/data/${type}`);
    }
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-display text-2xl">
          {isNew
            ? `New ${collection.label.toLowerCase().replace(/s$/, '')}`
            : String(record.name ?? id)}
        </h2>
        <Button
          onClick={() => setRawJson(rawJson == null ? JSON.stringify(record, null, 2) : null)}
        >
          {rawJson == null ? 'Raw JSON' : 'Back to form'}
        </Button>
        {hasEdits && <Button onClick={undoEdits}>Undo my edits</Button>}
        {!isNew && (
          <Button tone="danger" onClick={deleteRecord}>
            Delete
          </Button>
        )}
        <Button tone="primary" onClick={save}>
          {justSaved ? 'Saved' : 'Save'}
        </Button>
      </div>
      <p className="mb-3 text-sm text-ink-soft">
        Leave a field empty when you don't know it; it's stored as null and shown as a dash, never
        as 0. Tick “verified” once you've checked the record in your game.
      </p>
      {errors.length > 0 && (
        <ul className="mb-3 list-disc rounded-md bg-madder-soft/60 py-2 pr-3 pl-8 text-sm text-madder">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      {rawJson != null ? (
        <textarea
          value={rawJson}
          onChange={(event) => setRawJson(event.target.value)}
          spellCheck={false}
          rows={30}
          className="w-full rounded-md border border-thread bg-cloth p-3 font-mono text-xs text-ink"
          aria-label="Raw JSON"
        />
      ) : (
        <div className="rounded-lg border border-thread bg-cloth p-4">
          <ObjectFields
            value={record}
            onChange={(next) => setRecord(next)}
            templates={list}
            path={[]}
            top
          />
        </div>
      )}
    </div>
  );
}
