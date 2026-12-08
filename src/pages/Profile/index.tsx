/**
 * The profile page: playthroughs and their progress, display settings, and backups (JSON file
 * export/restore, weekly local snapshots and optional sync with a private GitHub gist).
 */
import { useRef, useState } from 'react';

import { Button, PageHeader, Section, TextInput } from '../../components/ui';
import { isUserStateBackup, normalizeUserState, type BackupInfo } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';
import { downloadBackup, pullFromGist, pushToGist } from './backup';
import { DisplaySettings } from './DisplaySettings';
import { PlaythroughList } from './PlaythroughList';
import { PlaythroughSettings } from './PlaythroughSettings';

/** A parsed backup that passed `isUserStateBackup`; only `backup` is touched before normalising. */
type ParsedBackup = { backup?: Partial<BackupInfo> } & Record<string, unknown>;

/** Playthroughs, settings and backup/sync controls. */
export function ProfilePage() {
  const { user, update, persisted, snapshots, restore } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const restoreFromFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as ParsedBackup;
      if (!isUserStateBackup(parsed)) throw new Error("not a Fortune's Weave Companion backup");
      if (!confirm('Replace everything on this device with that backup?')) return;
      // Backups never contain the token, so keep the one on this device.
      restore(
        normalizeUserState({
          ...parsed,
          backup: {
            ...parsed.backup,
            gistToken: user.backup.gistToken,
          },
        }),
      );
      setMessage('Backup restored.');
    } catch (error) {
      setMessage(`Couldn't restore: ${(error as Error).message}.`);
    }
  };

  const syncWithGist = async (direction: 'push' | 'pull') => {
    setSyncing(true);
    setMessage(null);
    try {
      if (direction === 'push') {
        const gistId = await pushToGist(user);
        update((current) => ({
          ...current,
          backup: {
            ...current.backup,
            gistId,
            lastGistSyncAt: new Date().toISOString(),
          },
        }));
        setMessage('Pushed to your private gist.');
      } else {
        const parsed = (await pullFromGist(user)) as ParsedBackup;
        if (!isUserStateBackup(parsed)) throw new Error("the gist doesn't hold a backup");
        if (!confirm("Replace this device's data with the gist's copy?")) return;
        restore(
          normalizeUserState({
            ...parsed,
            backup: {
              ...parsed.backup,
              gistToken: user.backup.gistToken,
              gistId: user.backup.gistId,
              lastGistSyncAt: new Date().toISOString(),
            },
          }),
        );
        setMessage('Pulled from your gist.');
      }
    } catch (error) {
      setMessage(`Sync failed: ${(error as Error).message}.`);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Playthrough and backup"
        sub="Each playthrough keeps its own progress, pinned class paths and spoiler level. Your data stays on this device unless you export or sync it."
      />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-10">
        <div className="min-w-0">
          <PlaythroughList />
          <PlaythroughSettings />
        </div>
        <aside className="min-w-0">
          <DisplaySettings />
          <Section title="Backup">
            <p className="text-sm text-ink-soft">
              {'Last exported: '}
              {user.backup.lastExportAt
                ? new Date(user.backup.lastExportAt).toLocaleDateString()
                : 'never'}
              .{' '}
              {persisted === true
                ? "This browser won't clear your data on its own."
                : persisted === false
                  ? 'This browser may clear stored data under pressure, so export regularly.'
                  : ''}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                tone="primary"
                onClick={() => {
                  downloadBackup(user);
                  update((current) => ({
                    ...current,
                    backup: {
                      ...current.backup,
                      lastExportAt: new Date().toISOString(),
                    },
                  }));
                }}
              >
                Export backup
              </Button>
              <Button onClick={() => fileInputRef.current?.click()}>Restore from file</Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(event) => {
                  if (event.target.files?.[0]) void restoreFromFile(event.target.files[0]);
                }}
              />
            </div>
            {snapshots.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-ink-soft">Weekly snapshots kept in this browser:</p>
                <ul className="mt-1 space-y-1 text-sm">
                  {snapshots.map((snapshot) => (
                    <li className="flex justify-between" key={snapshot.at}>
                      <span>{new Date(snapshot.at).toLocaleString()}</span>
                      <button
                        type="button"
                        className="text-woad underline"
                        onClick={() => {
                          if (confirm('Restore this snapshot? Current data will be replaced.')) {
                            restore(snapshot.data);
                          }
                        }}
                      >
                        Restore
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>
          <Section title="Sync with a private gist">
            <p className="text-sm text-ink-soft">
              Optional. Paste a GitHub token with only the “gist” scope; it's stored on this device
              and never included in backups.
            </p>
            <TextInput
              type="password"
              value={user.backup.gistToken ?? ''}
              onChange={(event) =>
                update((current) => ({
                  ...current,
                  backup: {
                    ...current.backup,
                    gistToken: event.target.value || null,
                  },
                }))
              }
              placeholder="GitHub token"
              aria-label="GitHub token"
              className="mt-2 w-full"
            />
            <TextInput
              value={user.backup.gistId ?? ''}
              onChange={(event) =>
                update((current) => ({
                  ...current,
                  backup: {
                    ...current.backup,
                    gistId: event.target.value.trim() || null,
                  },
                }))
              }
              placeholder="Gist id (blank creates one on first push)"
              aria-label="Gist id"
              className="mt-2 w-full"
            />
            <div className="mt-2 flex gap-2">
              <Button
                disabled={!user.backup.gistToken || syncing}
                onClick={() => void syncWithGist('push')}
              >
                Push
              </Button>
              <Button
                disabled={!user.backup.gistToken || !user.backup.gistId || syncing}
                onClick={() => void syncWithGist('pull')}
              >
                Pull
              </Button>
            </div>
            {user.backup.lastGistSyncAt && (
              <p className="mt-1 text-xs text-ink-faint">
                {'Last synced '}
                {new Date(user.backup.lastGistSyncAt).toLocaleString()}
              </p>
            )}
          </Section>
          {message && <p className="mt-4 rounded-md bg-woad-soft px-3 py-2 text-sm">{message}</p>}
        </aside>
      </div>
    </>
  );
}
