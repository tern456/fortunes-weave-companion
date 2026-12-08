/**
 * The data editor at `/data/<collection>/<id>`: browse every collection under `data/`, edit
 * records through generated forms, and export the edits back to the repo.
 */
import { PageHeader } from '../../components/ui';
import { COLLECTIONS } from '../../data/collections';
import type { GameRecord } from '../../data/types';
import { classNames } from '../../lib/format';
import { Link } from '../../lib/router';
import { useApp } from '../../state/AppProvider';
import { CoverageSummary } from './CoverageSummary';
import { ExportControls } from './ExportControls';
import type { JsonObject } from './jsonFields';
import { RecordEditor } from './RecordEditor';
import { RecordList } from './RecordList';

interface DataBrowserPageProps {
  /** Collection key; without one the page shows data coverage. */
  type: string | undefined;
  /** Record id, or `'new'`. */
  id: string | undefined;
}

/** Collection navigation, the selected collection's record list and the open record's editor. */
export function DataBrowserPage({ type, id }: DataBrowserPageProps) {
  const { data, full, bundled, user, editProblems } = useApp();
  const collection = COLLECTIONS.find((candidate) => candidate.key === type);
  const records: GameRecord[] = collection ? (data[collection.key] ?? []) : [];
  const dataEdits = user.dataEdits;
  const editCount = Object.values(dataEdits).reduce(
    (total, recordEdits) => total + Object.keys(recordEdits).length,
    0,
  );
  return (
    <>
      <PageHeader
        title="Data editor"
        sub="Every game fact lives in a JSON file under data/. Edit here with forms instead of by hand; your edits apply at once and stay on this device until you write them back to the repo."
      >
        {editCount > 0 && <ExportControls />}
      </PageHeader>
      {editProblems.length > 0 && (
        <div className="mb-4 rounded-md border border-madder/40 bg-madder-soft/50 p-3 text-sm">
          <p className="font-medium text-madder">
            These edits don't pass the schema, so they aren't applied:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {editProblems.map((problem) => (
              <li key={problem.type + problem.id}>
                <Link to={`/data/${problem.type}/${problem.id}`} className="underline">
                  {problem.type}/{problem.id}
                </Link>
                {': '}
                {problem.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-[200px_260px_minmax(0,1fr)] gap-6">
        <nav aria-label="Data types">
          <ul className="space-y-0.5">
            {COLLECTIONS.map((item) => {
              const editedCount = Object.keys(dataEdits[item.key] ?? {}).length;
              return (
                <li key={item.key}>
                  <Link
                    to={`/data/${item.key}`}
                    className={classNames(
                      'flex justify-between rounded-md px-3 py-1.5 text-sm',
                      item.key === type ? 'bg-ink text-cloth' : 'text-ink-soft hover:bg-cloth',
                    )}
                  >
                    <span>{item.label}</span>
                    <span className="opacity-70">
                      {editedCount ? `${editedCount} edited` : (data[item.key]?.length ?? 0)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {collection ? (
          <>
            <RecordList
              type={collection.key}
              list={records}
              selected={id}
              edited={dataEdits[collection.key] ?? {}}
            />
            <div className="min-w-0">
              {id ? (
                <RecordEditor
                  collection={collection}
                  id={id}
                  list={records}
                  original={((bundled[collection.key] as GameRecord[] | undefined) ?? []).find(
                    (record) => record.id === id,
                  )}
                  // An edit that failed validation isn't in `full`, so fall back to the raw edit.
                  current={
                    (((full[collection.key] as GameRecord[] | undefined) ?? []).find(
                      (record) => record.id === id,
                    ) ?? dataEdits[collection.key]?.[id]) as JsonObject | null | undefined
                  }
                  key={collection.key + id}
                />
              ) : (
                <p className="text-ink-soft">Pick a record, or add a new one.</p>
              )}
            </div>
          </>
        ) : (
          <div className="col-span-2">
            <CoverageSummary />
          </div>
        )}
      </div>
    </>
  );
}
