/** App-wide display settings on the profile page: spoiler shield, theme and portraits. */
import { SegmentedControl, Section } from '../../components/ui';
import type { SpoilerMode, ThemeSetting } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';

/** Spoiler shield, colour theme and portrait toggles, with a count of hidden entries. */
export function DisplaySettings() {
  const { user, update, hidden } = useApp();
  // Partial record, but only collections with hidden entries have a value.
  const hiddenTotal = (Object.values(hidden) as number[]).reduce((sum, count) => sum + count, 0);
  return (
    <Section title="Display">
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-soft">Spoiler shield</span>
          <SegmentedControl<SpoilerMode>
            label="Spoiler shield"
            value={user.settings.spoilerMode}
            onChange={(spoilerMode) =>
              update((current) => ({
                ...current,
                settings: {
                  ...current.settings,
                  spoilerMode,
                },
              }))
            }
            options={[
              {
                value: 'progress',
                label: 'On',
              },
              {
                value: 'all',
                label: 'Off',
              },
            ]}
          />
        </div>
        <p className="text-ink-faint">
          {user.settings.spoilerMode === 'all'
            ? 'Showing everything, including Part II and III.'
            : `${hiddenTotal} entries hidden past your progress.`}
        </p>
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-soft">Theme</span>
          <SegmentedControl<ThemeSetting>
            label="Theme"
            value={user.settings.theme}
            onChange={(theme) =>
              update((current) => ({
                ...current,
                settings: {
                  ...current.settings,
                  theme,
                  themeChosen: true,
                },
              }))
            }
            options={[
              {
                value: 'system',
                label: 'System',
              },
              {
                value: 'light',
                label: 'Light',
              },
              {
                value: 'dark',
                label: 'Dark',
              },
            ]}
          />
        </div>
        <label className="flex items-center justify-between gap-2">
          <span className="text-ink-soft">Portraits (Fire Emblem Wiki)</span>
          <input
            type="checkbox"
            checked={user.settings.portraits}
            onChange={(event) =>
              update((current) => ({
                ...current,
                settings: {
                  ...current.settings,
                  portraits: event.target.checked,
                },
              }))
            }
          />
        </label>
      </div>
    </Section>
  );
}
