/** Controls that write to the user's saved state: favorites, notes and verified marks. */
import type { CollectionKey } from '../../data/types';
import { useApp } from '../../state/AppProvider';

function StarIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
      <path
        d="M10 1.8l2.5 5.3 5.7.7-4.2 3.9 1.1 5.7L10 14.6l-5.1 2.8 1.1-5.7L1.8 7.8l5.7-.7z"
        fill={on ? 'var(--weld)' : 'none'}
        stroke={on ? 'var(--weld)' : 'currentColor'}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface FavoriteButtonProps {
  /** Favorite key, e.g. `characters:sirocco`. */
  k: string;
  /** Record name used in the "Favorite <label>" text. */
  label: string;
}

/** Toggles a record in the user's favorites. */
export function FavoriteButton({ k: favoriteKey, label }: FavoriteButtonProps) {
  const { user, update } = useApp();
  const isFavorite = user.favorites.includes(favoriteKey);
  return (
    <button
      type="button"
      onClick={() =>
        update((current) => ({
          ...current,
          favorites: isFavorite
            ? current.favorites.filter((key) => key !== favoriteKey)
            : [...current.favorites, favoriteKey],
        }))
      }
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-ink-soft hover:bg-cloth-2"
      aria-pressed={isFavorite}
    >
      <StarIcon on={isFavorite} /> {isFavorite ? 'Favorite' : `Favorite ${label}`}
    </button>
  );
}

interface NotesFieldProps {
  /** Notes key, e.g. `characters:sirocco`. */
  k: string;
  placeholder?: string;
}

/** A textarea bound to the user's notes for one key; clearing it deletes the note. */
export function NotesField({ k: noteKey, placeholder }: NotesFieldProps) {
  const { user, update } = useApp();
  return (
    <textarea
      value={user.notes[noteKey] ?? ''}
      onChange={(event) => {
        const text = event.target.value;
        update((current) => {
          const notes = {
            ...current.notes,
          };
          if (text) notes[noteKey] = text;
          else delete notes[noteKey];
          return {
            ...current,
            notes,
          };
        });
      }}
      placeholder={placeholder ?? 'Your notes'}
      rows={3}
      className="w-full resize-y rounded-md border border-thread bg-cloth px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
    />
  );
}

interface VerifiedToggleProps {
  type: CollectionKey;
  id: string;
}

/**
 * A "Checked in my game" checkbox. Ticking it stores a data edit of the whole record
 * with `verified` set. Renders nothing if the record doesn't exist.
 */
export function VerifiedToggle({ type, id }: VerifiedToggleProps) {
  const { full, update } = useApp();
  const record = full[type]?.find((candidate) => candidate.id === id);
  return record ? (
    <label
      className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-soft"
      title="Tick once you've checked this record against your own game"
    >
      <input
        type="checkbox"
        checked={!!record.verified}
        onChange={(event) => {
          const verified = event.target.checked;
          update((current) => ({
            ...current,
            dataEdits: {
              ...current.dataEdits,
              [type]: {
                ...(current.dataEdits[type] ?? {}),
                [id]: {
                  ...record,
                  verified,
                },
              },
            },
          }));
        }}
        className="accent-[var(--moss)]"
      />
      Checked in my game
    </label>
  ) : null;
}
