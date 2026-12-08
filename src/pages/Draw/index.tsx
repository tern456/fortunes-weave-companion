/**
 * Fortune's Draw page: pick a target, route and rules, then draw a random team. The last draw
 * (options and result) is saved on the profile; cards can be locked or rerolled, and draws can
 * be shared and reloaded as codes.
 */
import { useMemo, useState } from 'react';

import { Button, PageHeader, SegmentedControl, SelectField, TextInput } from '../../components/ui';
import { ROUTE_NAMES } from '../../lib/labels';
import { getRouteState, toggleInList } from '../../lib/routeState';
import { ROUTE_IDS, type DrawCard, type DrawOptions, type LockedSlot } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';
import {
  createDrawOptions,
  drawTeam,
  getTeamSize,
  parseDrawCode,
  randomSeed,
  type DrawContext,
} from './draw';
import { DrawResultView } from './DrawResultView';
import { RulesEditor } from './RulesEditor';

/** The `/draw` page. */
export function DrawPage() {
  const { data, profile, user, update, updateProfile, classConsensus, characterConsensus } =
    useApp();
  const lastDraw = profile.lastDraw;
  const [options, setOptions] = useState<DrawOptions>(() =>
    lastDraw?.options
      ? { ...createDrawOptions(profile), ...lastDraw.options }
      : createDrawOptions(profile),
  );
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const result = lastDraw?.result ?? null;
  const drawContext = useMemo<DrawContext>(
    () => ({
      data,
      characterConsensus,
      fitContext: { classConsensus, votes: data.tierSources },
    }),
    [data, classConsensus, characterConsensus],
  );

  const changeOptions = (changes: Partial<DrawOptions>) =>
    setOptions((current) => ({ ...current, ...changes }));

  /** Classes unlocked (quests done) on the draw's route, or on every finished route for Part III. */
  const getUnlockedClasses = (drawOptions: DrawOptions) => {
    const routes =
      drawOptions.target === 'part2'
        ? [drawOptions.route ?? profile.route]
        : drawOptions.finishedRoutes;
    return [...new Set(routes.flatMap((route) => getRouteState(profile, route).unlockedClasses))];
  };

  /**
   * Draws with `drawOptions` and saves the result as the last draw. When rerolling a slot,
   * `savedOptions` are the page's options (without the temporary locks) and card lock flags
   * follow them.
   */
  const runDraw = (drawOptions: DrawOptions, savedOptions?: DrawOptions) => {
    let drawn = drawTeam(
      { ...drawOptions, unlockedClasses: getUnlockedClasses(drawOptions) },
      drawContext,
    );
    if (savedOptions) {
      drawn = {
        ...drawn,
        cards: drawn.cards.map((card) => ({ ...card, locked: card.slot in savedOptions.locked })),
      };
    }
    updateProfile((current) => ({
      ...current,
      lastDraw: { options: savedOptions ?? drawOptions, result: drawn },
    }));
  };

  const drawAgain = () => {
    const next = { ...options, seed: randomSeed() };
    setOptions(next);
    runDraw(next);
  };

  const toggleLock = (card: DrawCard) => {
    const locked = { ...options.locked };
    if (locked[card.slot]) {
      delete locked[card.slot];
    } else {
      locked[card.slot] = { characterId: card.characterId, classId: card.classId };
    }
    const next = { ...options, locked };
    setOptions(next);
    if (result) {
      updateProfile((current) => ({
        ...current,
        lastDraw: {
          options: next,
          result: {
            ...result,
            cards: result.cards.map((resultCard) =>
              resultCard.slot === card.slot
                ? { ...resultCard, locked: !!locked[card.slot] }
                : resultCard,
            ),
          },
        },
      }));
    }
  };

  /** Redraws one slot by temporarily locking every other card. */
  const rerollSlot = (card: DrawCard) => {
    if (!result) return;
    const locked: Record<number, LockedSlot> = {};
    for (const other of result.cards) {
      if (other.slot !== card.slot) {
        locked[other.slot] = { characterId: other.characterId, classId: other.classId };
      }
    }
    runDraw({ ...options, locked, seed: randomSeed() }, options);
  };

  const loadCode = () => {
    const parsed = parseDrawCode(codeInput);
    if (
      !parsed ||
      !parsed.seed ||
      (parsed.target === 'part2' && !ROUTE_IDS.includes(parsed.route ?? ''))
    ) {
      setCodeError("That doesn't look like a draw code.");
      return;
    }
    setCodeError(null);
    const finishedRoutes = parsed.finishedRoutes ?? options.finishedRoutes;
    const next: DrawOptions = {
      ...options,
      ...parsed,
      locked: {},
      finishedRoutes:
        parsed.target === 'part2' && parsed.route && !finishedRoutes.includes(parsed.route)
          ? [...finishedRoutes, parsed.route]
          : finishedRoutes,
    };
    setOptions(next);
    runDraw(next);
  };

  const savePreset = (name: string) =>
    update((current) => ({
      ...current,
      drawPresets: [
        ...current.drawPresets.filter((preset) => preset.name !== name),
        { id: `user-${Date.now().toString(36)}`, name, rules: options.rules },
      ],
    }));

  const deletePreset = (id: string) =>
    update((current) => ({
      ...current,
      drawPresets: current.drawPresets.filter((preset) => preset.id !== id),
    }));

  const lockedCount = Object.keys(options.locked).length;

  return (
    <>
      <PageHeader
        title="Fortune's Draw"
        sub="Let the app pick a team and classes for your next run. Draws lean toward good fits; turn up Chaos for pure randomness. Each draw has a code, so a friend can roll the same team."
      />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-6 text-sm">
          <div className="space-y-2">
            <SegmentedControl
              label="Draw for"
              value={options.target}
              onChange={(target) => changeOptions({ target, locked: {} })}
              options={[
                { value: 'part2', label: 'Part II team' },
                { value: 'part3', label: 'Part III team' },
              ]}
            />
            {options.target === 'part2' ? (
              <SelectField
                label="Part II route"
                value={options.route ?? ''}
                onChange={(route) =>
                  changeOptions({
                    route,
                    teamSize: getTeamSize(route),
                    locked: {},
                    finishedRoutes: options.finishedRoutes.includes(route)
                      ? options.finishedRoutes
                      : [...options.finishedRoutes, route],
                  })
                }
              >
                {ROUTE_IDS.map((route) => (
                  <option value={route} key={route}>
                    {ROUTE_NAMES[route]}'s Path
                  </option>
                ))}
              </SelectField>
            ) : null}
          </div>
          <fieldset>
            <legend className="mb-1 font-display text-ink">Finished Part I routes</legend>
            <p className="mb-1.5 text-ink-faint">
              {options.target === 'part3'
                ? "Part III pools every finished route's recruits."
                : 'Used by the Random lord rule.'}
            </p>
            <div className="flex flex-wrap gap-3">
              {ROUTE_IDS.map((route) => (
                <label className="flex items-center gap-1.5" key={route}>
                  <input
                    type="checkbox"
                    checked={options.finishedRoutes.includes(route)}
                    onChange={(event) =>
                      changeOptions({
                        finishedRoutes: toggleInList(
                          options.finishedRoutes,
                          route,
                          event.target.checked,
                        ),
                      })
                    }
                    className="accent-madder"
                  />
                  {ROUTE_NAMES[route]}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center justify-between gap-3">
            <span>Team size</span>
            <input
              type="number"
              aria-label="Team size"
              min={1}
              max={20}
              value={options.teamSize}
              onChange={(event) =>
                changeOptions({
                  teamSize: Math.max(1, Math.min(20, Number(event.target.value) || 1)),
                })
              }
              className="w-16 rounded-md border border-thread bg-cloth px-2 py-1 text-right tabular"
            />
          </label>
          <div>
            <label className="flex items-center justify-between gap-3">
              <span>Chaos</span>
              <span className="tabular text-ink-soft">{Math.round(options.chaos * 100)}%</span>
            </label>
            <input
              type="range"
              aria-label="Chaos"
              min={0}
              max={1}
              step={0.1}
              value={options.chaos}
              onChange={(event) => changeOptions({ chaos: Number(event.target.value) })}
              className="w-full accent-madder"
            />
            <p className="text-ink-faint">0% favours each unit's best classes; 100% ignores fit.</p>
          </div>
          <div className="space-y-1.5">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={options.unlockedOnly}
                onChange={(event) => changeOptions({ unlockedOnly: event.target.checked })}
                className="mt-1 accent-madder"
              />
              <span>
                Only classes I've unlocked
                <span className="block text-ink-faint">
                  {'Advanced and higher classes need their quest ticked on the Quests page. '}
                  {getUnlockedClasses(options).length}
                  {' unlocked.'}
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={options.part2RecruitsMet}
                onChange={(event) => changeOptions({ part2RecruitsMet: event.target.checked })}
                className="mt-1 accent-madder"
              />
              <span>
                Include Part II recruits
                <span className="block text-ink-faint">
                  Units who join in Part II when you've met their conditions.
                </span>
              </span>
            </label>
          </div>
          <RulesEditor
            rules={options.rules}
            userPresets={user.drawPresets}
            onRulesChange={(rules) => changeOptions({ rules })}
            onSavePreset={savePreset}
            onDeletePreset={deletePreset}
          />
          <Button tone="primary" onClick={drawAgain} className="w-full py-2 text-base">
            {result ? 'Draw again' : 'Draw a team'}
          </Button>
          {lockedCount > 0 && (
            <p className="text-ink-faint">
              {lockedCount}
              {' locked slots stay put.'}
            </p>
          )}
          <div className="border-t border-thread pt-4">
            <label className="mb-1 block font-display text-ink" htmlFor="draw-code">
              Load a draw code
            </label>
            <div className="flex gap-2">
              <TextInput
                id="draw-code"
                placeholder="leda.13.3.a.-.k2f9qx"
                value={codeInput}
                onChange={(event) => setCodeInput(event.target.value)}
                className="min-w-0 flex-1 font-mono"
              />
              <Button onClick={loadCode} disabled={!codeInput.trim()}>
                Load
              </Button>
            </div>
            {codeError && <p className="mt-1 text-madder">{codeError}</p>}
          </div>
        </aside>
        <div className="min-w-0">
          {result ? (
            <DrawResultView result={result} onLock={toggleLock} onReroll={rerollSlot} />
          ) : (
            <div className="rounded-lg border border-dashed border-thread px-6 py-16 text-center text-ink-soft">
              Pick a route and a theme, then draw a team.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
