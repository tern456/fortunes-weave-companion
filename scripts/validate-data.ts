/**
 * Data integrity check: `npm run validate:data`.
 *
 * Reads every JSON file under `data/`, runs the checks in `src/data/validate.ts` and prints
 * the problems. Exits with code 1 if there is any error (warnings alone exit 0).
 * Pass `--quiet` to hide warnings, `--json` for machine-readable output.
 */
import { resolve } from 'node:path';
import { readDataDir } from '../src/data/readDataDir';
import { formatIssue, issuesOfLevel, validateDataFiles } from '../src/data/validate';

const args = process.argv.slice(2);
const dataDir = resolve(import.meta.dirname, '..', 'data');

let issues;
try {
  issues = validateDataFiles(readDataDir(dataDir));
} catch (cause) {
  console.error(`Could not read ${dataDir}: ${(cause as Error).message}`);
  process.exit(1);
}

const errors = issuesOfLevel(issues, 'error');
const warnings = issuesOfLevel(issues, 'warning');

if (args.includes('--json')) {
  console.log(JSON.stringify(issues, null, 2));
} else {
  for (const issue of args.includes('--quiet') ? errors : [...errors, ...warnings]) {
    console.log(formatIssue(issue));
  }
  console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
}

process.exit(errors.length ? 1 : 0);
