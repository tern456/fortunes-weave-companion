/**
 * Backup helpers for the profile page: serialising the user state (without the gist token),
 * downloading it as a JSON file, and pushing to / pulling from a private GitHub gist.
 */
import type { UserState } from '../../lib/userState';

/** File name the backup uses inside the gist. */
const GIST_FILE_NAME = 'fortunes-weave-backup.json';

/** The parts of a GitHub gist response the sync code reads. */
interface GistResponse {
  id: string;
  files?: Record<string, GistFile | undefined>;
}

interface GistFile {
  content: string;
  truncated?: boolean;
  raw_url: string;
}

/** The user state as pretty-printed JSON, with the gist token removed. */
function serializeBackup(user: UserState): string {
  return JSON.stringify(
    {
      ...user,
      backup: {
        ...user.backup,
        gistToken: null,
      },
    },
    null,
    2,
  );
}

/** Downloads the user state as a dated JSON backup file. */
export function downloadBackup(user: UserState): void {
  const blob = new Blob([serializeBackup(user)], {
    type: 'application/json',
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `fortunes-weave-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1e3);
}

/** Calls the GitHub REST API with the user's token; throws a readable error on failure. */
async function githubRequest<T>(
  token: string | null,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? 'GitHub rejected the token'
        : response.status === 404
          ? 'Gist not found'
          : `GitHub error ${response.status}`,
    );
  }
  return response.json() as Promise<T>;
}

/**
 * Writes the backup to the user's gist, creating a private gist if no id is set yet.
 * Resolves to the gist id.
 */
export async function pushToGist(user: UserState): Promise<string> {
  const token = user.backup.gistToken;
  const body = {
    description: "Fortune's Weave Companion backup",
    files: {
      [GIST_FILE_NAME]: {
        content: serializeBackup(user),
      },
    },
  };
  if (user.backup.gistId) {
    await githubRequest<GistResponse>(token, `/gists/${user.backup.gistId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    return user.backup.gistId;
  }
  const created = await githubRequest<GistResponse>(token, '/gists', {
    method: 'POST',
    body: JSON.stringify({
      ...body,
      public: false,
    }),
  });
  return created.id;
}

/** Reads and parses the backup file from the user's gist (following the raw URL if truncated). */
export async function pullFromGist(user: UserState): Promise<unknown> {
  const gist = await githubRequest<GistResponse>(
    user.backup.gistToken,
    `/gists/${user.backup.gistId}`,
  );
  const file = gist.files?.[GIST_FILE_NAME];
  if (!file) throw new Error(`That gist has no ${GIST_FILE_NAME}`);
  const content = file.truncated ? await (await fetch(file.raw_url)).text() : file.content;
  return JSON.parse(content) as unknown;
}
