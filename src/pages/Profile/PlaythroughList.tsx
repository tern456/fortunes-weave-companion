/** The list of playthroughs on the profile page: switch, create and delete playthroughs. */
import { Badge, Button, Section } from '../../components/ui';
import { classNames } from '../../lib/format';
import { ROUTE_NAMES } from '../../lib/labels';
import { createProfile } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';

/** Display name of a profile difficulty. */
function difficultyName(difficulty: string): string {
  if (difficulty === 'hard') return 'Hard';
  if (difficulty === 'normal') return 'Normal';
  return 'Maddening';
}

/** Lists every playthrough with its route, difficulty and mode; the active one is marked. */
export function PlaythroughList() {
  const { user, update, profile } = useApp();
  return (
    <Section
      title="Playthroughs"
      aside={
        <Button
          onClick={() => {
            const newProfile = createProfile(`Run ${user.profiles.length + 1}`, profile.route);
            update((current) => ({
              ...current,
              profiles: [...current.profiles, newProfile],
              activeProfileId: newProfile.id,
            }));
          }}
        >
          New playthrough
        </Button>
      }
    >
      <ul className="space-y-2">
        {user.profiles.map((playthrough) => (
          <li
            className={classNames(
              'flex items-center justify-between gap-3 rounded-md border px-3 py-2',
              playthrough.id === profile.id ? 'border-ink bg-cloth' : 'border-thread',
            )}
            key={playthrough.id}
          >
            <button
              type="button"
              className="text-left"
              onClick={() =>
                update((current) => ({
                  ...current,
                  activeProfileId: playthrough.id,
                }))
              }
            >
              <span className="font-medium">{playthrough.name}</span>{' '}
              <span className="text-sm text-ink-soft">
                {ROUTE_NAMES[playthrough.route]}
                {', '}
                {difficultyName(playthrough.difficulty)}
                {', '}
                {playthrough.mode === 'classic' ? 'Classic' : 'Casual'}
              </span>
            </button>
            {playthrough.id === profile.id ? (
              <Badge tone="moss">Active</Badge>
            ) : (
              <button
                type="button"
                className="text-sm text-ink-faint underline"
                onClick={() => {
                  if (confirm(`Delete ${playthrough.name}?`)) {
                    update((current) => ({
                      ...current,
                      profiles: current.profiles.filter((other) => other.id !== playthrough.id),
                    }));
                  }
                }}
              >
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
