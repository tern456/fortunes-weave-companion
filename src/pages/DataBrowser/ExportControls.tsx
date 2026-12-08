/**
 * Header actions shown while the user has data edits: write the edited files into the repo's
 * data folder, download them as a change file, or discard every edit.
 */
import { useMemo, useState } from 'react';

import { Button } from '../../components/ui';
import { buildEditedFiles } from '../../data/collections';
import { useApp } from '../../state/AppProvider';

/** The File System Access API's directory picker, which the DOM typings don't include yet. */
interface DirectoryPicker {
  showDirectoryPicker(options: {
    mode: 'readwrite';
    id: string;
  }): Promise<FileSystemDirectoryHandle>;
}

const pickDataFolder = () =>
  (window as unknown as DirectoryPicker).showDirectoryPicker({
    mode: 'readwrite',
    id: 'fw-data',
  });

/** Export and discard buttons for the user's data edits, with a status line below them. */
export function ExportControls() {
  const { bundled, full, user, update } = useApp();
  const [status, setStatus] = useState<string | null>(null);
  const editedFiles = useMemo(
    () => buildEditedFiles(bundled, full, user.dataEdits),
    [bundled, full, user.dataEdits],
  );
  const fileCount = Object.keys(editedFiles).length;

  const discardEdits = () =>
    update((state) => ({
      ...state,
      dataEdits: {},
    }));

  /** Writes each edited file under the picked folder; deleted per-record files are removed. */
  const writeToDataFolder = async () => {
    try {
      const root = await pickDataFolder();
      try {
        await root.getFileHandle('manifest.json');
      } catch {
        setStatus("That folder has no manifest.json. Pick the repo's data folder.");
        return;
      }
      for (const [path, contents] of Object.entries(editedFiles)) {
        const segments = path.split('/');
        let folder = root;
        for (const name of segments.slice(0, -1)) {
          folder = await folder.getDirectoryHandle(name, {
            create: true,
          });
        }
        const fileName = segments[segments.length - 1];
        if (contents === null) {
          await folder.removeEntry(fileName).catch(() => {});
          continue;
        }
        const writable = await (
          await folder.getFileHandle(fileName, {
            create: true,
          })
        ).createWritable();
        await writable.write(JSON.stringify(contents, null, 2) + '\n');
        await writable.close();
      }
      setStatus(
        `Wrote ${fileCount} file${fileCount > 1 ? 's' : ''}. Run npm run validate and npm run diff, then commit. Your edits stay here until you clear them.`,
      );
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        setStatus(`Couldn't write: ${(error as Error).message}`);
      }
    }
  };

  const downloadChanges = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            kind: 'fortunes-weave-data-changes',
            createdAt: new Date().toISOString(),
            files: editedFiles,
          },
          null,
          2,
        ),
      ],
      {
        type: 'application/json',
      },
    );
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `data-changes-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1e3);
    setStatus('Downloaded. In the repo, run: npm run apply-changes -- path/to/that-file.json');
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        {'showDirectoryPicker' in window && (
          <Button tone="primary" onClick={writeToDataFolder}>
            {'Write '}
            {fileCount}
            {' file'}
            {fileCount > 1 ? 's' : ''}
            {' to data folder'}
          </Button>
        )}
        <Button onClick={downloadChanges}>Download changes</Button>
        <Button
          tone="danger"
          onClick={() => {
            if (confirm('Discard all your data edits?')) discardEdits();
          }}
        >
          Discard edits
        </Button>
      </div>
      {status && <p className="max-w-md text-right text-sm text-ink-soft">{status}</p>}
    </div>
  );
}
