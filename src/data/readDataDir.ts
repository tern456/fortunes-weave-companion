import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { DataFiles } from './assemble';

/** Node-only: read every JSON file under `dir` into the shape `assembleGameData` expects. */
export function readDataDir(dir: string): DataFiles {
  const files: DataFiles = {};
  const walk = (current: string) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.json')) {
        files[relative(dir, full).split(sep).join('/')] = JSON.parse(readFileSync(full, 'utf8'));
      }
    }
  };
  walk(dir);
  return files;
}
