/**
 * Settings of the active playthrough: name, route, difficulty, mode, story progress per route
 * and free-form notes.
 */
import { SegmentedControl, SelectField, Section, TextInput } from '../../components/ui';
import { ROUTE_NAMES } from '../../lib/labels';
import { switchRoute } from '../../lib/routeState';
import { ROUTE_IDS, type PlayMode } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';

/** Edits the active playthrough and its progress on each route. */
export function PlaythroughSettings() {
  const { profile, updateProfile, full } = useApp();

  /** Numbered chapter names of `part` on a route (Part I chapters differ per route). */
  const getChapterNames = (routeId: string, part: number): string[] =>
    part === 1
      ? (full.routes
          .find((route) => route.id === routeId)
          ?.chapters.map((chapter) => `${chapter.n}. ${chapter.name}`) ?? [])
      : (full.partRules.parts
          .find((partRule) => partRule.id === `part${part}`)
          ?.chapters?.map((chapterName, index) => `${index + 1}. ${chapterName}`) ?? []);

  const setProgress = (routeId: string, part: number, chapter: number) =>
    updateProfile((current) => ({
      ...current,
      progress: {
        ...current.progress,
        [routeId]: {
          part,
          chapter,
        },
      },
    }));

  return (
    <Section title="This playthrough">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block text-sm text-ink-soft">
          Name
          <TextInput
            value={profile.name}
            onChange={(event) =>
              updateProfile((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
            className="mt-1 block w-full"
          />
        </label>
        <SelectField
          label="Playing as"
          value={profile.route}
          onChange={(route) => updateProfile((current) => switchRoute(current, route))}
        >
          {ROUTE_IDS.map((routeId) => (
            <option value={routeId} key={routeId}>
              {ROUTE_NAMES[routeId]}
            </option>
          ))}
        </SelectField>
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          Difficulty
          <SegmentedControl
            label="Difficulty"
            value={profile.difficulty}
            onChange={(difficulty) =>
              updateProfile((current) => ({
                ...current,
                difficulty,
              }))
            }
            options={full.meta.difficulties.map((difficulty) => ({
              value: difficulty.id,
              label: difficulty.name,
              disabled: !difficulty.available,
            }))}
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          Mode
          <SegmentedControl<PlayMode>
            label="Mode"
            value={profile.mode}
            onChange={(mode) =>
              updateProfile((current) => ({
                ...current,
                mode,
              }))
            }
            options={[
              {
                value: 'classic',
                label: 'Classic',
              },
              {
                value: 'casual',
                label: 'Casual',
              },
            ]}
          />
        </div>
      </div>
      <h3 className="mt-6 mb-2 font-display text-lg">Progress per route</h3>
      <p className="mb-3 text-sm text-ink-soft">
        The spoiler shield hides anything past the furthest point you've reached. Part III combines
        recruits from every finished Part I route.
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-ink-soft">
            <th className="py-1 font-medium">Route</th>
            <th className="py-1 font-medium">Part</th>
            <th className="py-1 font-medium">Chapter</th>
            <th className="py-1 font-medium">Part I finished</th>
          </tr>
        </thead>
        <tbody>
          {ROUTE_IDS.map((routeId) => {
            const progress = profile.progress[routeId];
            const chapterNames = progress ? getChapterNames(routeId, progress.part) : [];
            return (
              <tr className="border-t border-thread/60" key={routeId}>
                <td className="py-2 font-medium">{ROUTE_NAMES[routeId]}</td>
                <td className="py-2">
                  <select
                    aria-label={`${ROUTE_NAMES[routeId]} part`}
                    value={progress?.part ?? 0}
                    onChange={(event) => {
                      const part = Number(event.target.value);
                      if (part) {
                        setProgress(routeId, part, 1);
                      } else {
                        updateProfile((current) => {
                          const nextProgress = {
                            ...current.progress,
                          };
                          delete nextProgress[routeId];
                          return {
                            ...current,
                            progress: nextProgress,
                          };
                        });
                      }
                    }}
                    className="rounded border border-thread bg-cloth px-2 py-1"
                  >
                    <option value={0}>Not started</option>
                    <option value={1}>Part I</option>
                    <option value={2}>Part II: War</option>
                    <option value={3}>Part III: Salvation</option>
                  </select>
                </td>
                <td className="py-2">
                  {progress && (
                    <select
                      aria-label={`${ROUTE_NAMES[routeId]} chapter`}
                      value={progress.chapter}
                      onChange={(event) =>
                        setProgress(routeId, progress.part, Number(event.target.value))
                      }
                      className="max-w-[18rem] rounded border border-thread bg-cloth px-2 py-1"
                    >
                      {(chapterNames.length ? chapterNames : ['1']).map((chapterName, index) => (
                        <option value={index + 1} key={index}>
                          {chapterName}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="py-2">
                  <input
                    type="checkbox"
                    aria-label={`${ROUTE_NAMES[routeId]} Part I finished`}
                    checked={profile.finishedRoutes.includes(routeId)}
                    onChange={(event) =>
                      updateProfile((current) => ({
                        ...current,
                        finishedRoutes: event.target.checked
                          ? [...current.finishedRoutes, routeId]
                          : current.finishedRoutes.filter((finished) => finished !== routeId),
                      }))
                    }
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <label className="mt-4 block text-sm text-ink-soft">
        Playthrough notes
        <textarea
          value={profile.notes}
          onChange={(event) =>
            updateProfile((current) => ({
              ...current,
              notes: event.target.value,
            }))
          }
          rows={3}
          className="mt-1 w-full rounded-md border border-thread bg-cloth px-3 py-2 text-ink"
        />
      </label>
    </Section>
  );
}
