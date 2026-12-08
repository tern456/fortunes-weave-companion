/**
 * Consensus tier list page for characters or classes: filters (difficulty, phase, route, guests),
 * one tier board per class tier (or a single board for characters), the per-entry breakdown, the
 * Sources panel and the user's drag-and-drop overrides.
 */
import { useMemo, useState } from 'react';

import { Button, PageHeader, SegmentedControl } from '../../components/ui';
import type { TierOverride } from '../../data/types';
import { isCharacterOnRoute, isClassAvailableOnRoute } from '../../lib/classFit';
import { ROUTE_NAMES } from '../../lib/labels';
import { updateQuery, useRoute } from '../../lib/router';
import { TIER_POINTS } from '../../lib/tiers';
import type { TierPhase } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';
import { ConsensusBreakdown } from './ConsensusBreakdown';
import { SourcesPanel } from './SourcesPanel';
import { TierBoard, type TierChip, type TierKind } from './TierBoard';

/** Class tiers that get their own board on the class tier list. */
const RANKED_CLASS_TIERS = ['beginner', 'specialty', 'advanced', 'master', 'divine'];

/** The tier list page; `kind` picks characters or classes. */
export function TierListPage({ kind }: { kind: TierKind }) {
  const { data, full, classConsensus, characterConsensus, user, update, profile } = useApp();
  const { query } = useRoute();
  const route = query.get('route') ?? 'all';
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showSources, setShowSources] = useState(false);
  const [showGuests, setShowGuests] = useState(false);
  const consensus = kind === 'class' ? classConsensus : characterConsensus;
  const overridesKey = kind === 'class' ? 'classes' : 'characters';

  const chips = useMemo<TierChip[]>(
    () =>
      kind === 'class'
        ? data.classes
            .filter((gameClass) => !gameClass.enemyOnly && gameClass.tier !== 'base')
            .map((gameClass) => ({
              id: gameClass.id,
              name: gameClass.name,
              group: gameClass.tier,
              colorGroup: gameClass.group,
              dim: route !== 'all' && !isClassAvailableOnRoute(gameClass, route),
              dimReason: gameClass.unlock.routes.length
                ? `${gameClass.unlock.routes.map((routeId) => ROUTE_NAMES[routeId]).join('/')} only`
                : undefined,
            }))
        : data.characters
            .filter((character) => showGuests || !character.isGuest)
            .map((character) => ({
              id: character.id,
              name: character.name,
              group: 'all',
              portrait: character.portrait?.url,
              dim:
                route !== 'all' &&
                !(character.id === route || isCharacterOnRoute(character, route)),
              dimReason: 'Not on this route',
            })),
    [kind, data.classes, data.characters, route, showGuests],
  );

  const boards =
    kind === 'class'
      ? data.meta.classTiers.filter((classTier) => RANKED_CLASS_TIERS.includes(classTier.id))
      : [{ id: 'all', name: '' }];

  /** Sets (or with `points == null`, removes) the user's score for one entry. */
  const setOverride = (id: string, points: number | null | undefined, note?: string) =>
    update((current) => {
      const overrides: Record<string, TierOverride> = { ...current.overrides[overridesKey] };
      if (points == null) {
        delete overrides[id];
      } else {
        overrides[id] = { points, note: note ?? overrides[id]?.note ?? '' };
      }
      return { ...current, overrides: { ...current.overrides, [overridesKey]: overrides } };
    });

  const sources = full.tierSources.filter((source) => source.kind === kind);
  const selectedResult = selectedId ? consensus.get(selectedId) : null;
  const selectedChip = chips.find((chip) => chip.id === selectedId);
  const overrideCount = Object.keys(user.overrides[overridesKey]).length;
  const enabledSourceCount = sources.filter(
    (source) =>
      (source.focus ?? 'overall') === 'overall' &&
      (user.sourceToggles[source.id] ?? source.enabled),
  ).length;

  return (
    <>
      <PageHeader
        title={kind === 'class' ? 'Class tier list' : 'Character tier list'}
        sub={
          kind === 'class'
            ? 'A weighted average of published class rankings, recomputed when sources or patches change. Drag a class to another row to set your own score.'
            : 'Averaged from Game8, Pocket Tactics, KeenGamer, Mobalytics and any list you paste in under Sources. Some lists leave out the lords because you always field them. Drag to set your own score.'
        }
      >
        <Button onClick={() => setShowSources((shown) => !shown)} aria-expanded={showSources}>
          {showSources ? 'Hide sources' : `Sources (${enabledSourceCount} on)`}
        </Button>
        {overrideCount > 0 && (
          <Button
            tone="danger"
            onClick={() =>
              update((current) => ({
                ...current,
                overrides: { ...current.overrides, [overridesKey]: {} },
              }))
            }
          >
            {'Clear '}
            {overrideCount}
            {' override'}
            {overrideCount > 1 ? 's' : ''}
          </Button>
        )}
      </PageHeader>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SegmentedControl
          label="Difficulty"
          value={user.settings.tierDifficulty}
          onChange={(difficulty) =>
            update((current) => ({
              ...current,
              settings: { ...current.settings, tierDifficulty: difficulty },
            }))
          }
          options={data.meta.difficulties.map((difficulty) => ({
            value: difficulty.id,
            label: difficulty.name,
            disabled: !difficulty.available,
            title: difficulty.note,
          }))}
        />
        <SegmentedControl<TierPhase>
          label="Game phase"
          value={user.settings.tierPhase}
          onChange={(phase) =>
            update((current) => ({
              ...current,
              settings: { ...current.settings, tierPhase: phase },
            }))
          }
          options={[
            { value: 'part1-2', label: 'Parts I–II' },
            { value: 'part3', label: 'Part III' },
          ]}
        />
        <SegmentedControl
          label="Route"
          value={route}
          onChange={(routeId) => updateQuery({ route: routeId === 'all' ? null : routeId })}
          options={[
            { value: 'all', label: 'All routes' },
            ...Object.entries(ROUTE_NAMES).map(([routeId, routeName]) => ({
              value: routeId,
              label: routeName,
            })),
          ]}
        />
        {kind === 'character' && (
          <label className="inline-flex items-center gap-2 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={showGuests}
              onChange={(event) => setShowGuests(event.target.checked)}
            />
            {' Guests'}
          </label>
        )}
        {route === 'all' && profile.route && (
          <button
            type="button"
            className="text-sm text-woad underline"
            onClick={() => updateQuery({ route: profile.route })}
          >
            Filter to my route ({ROUTE_NAMES[profile.route]})
          </button>
        )}
      </div>
      {user.settings.tierPhase === 'part3' && (
        <p className="mb-4 rounded-md bg-weld-soft px-3 py-2 text-sm text-weld">
          No published list covers Part III yet, so Parts I–II rankings count at half weight here.
        </p>
      )}
      {showSources && <SourcesPanel kind={kind} />}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8">
        <div className="min-w-0 space-y-8">
          {boards.map((board) => {
            const boardChips = chips.filter((chip) => chip.group === board.id);
            return boardChips.length ? (
              <div key={board.id}>
                {board.name && <h2 className="mb-2 font-display text-2xl">{board.name}</h2>}
                <TierBoard
                  chips={boardChips}
                  consensus={consensus}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onDropTier={(id, tier) => setOverride(id, tier ? TIER_POINTS[tier] : null)}
                  kind={kind}
                />
              </div>
            ) : null;
          })}
        </div>
        <aside className="sticky top-4 self-start">
          {selectedResult && selectedChip ? (
            <ConsensusBreakdown
              result={selectedResult}
              chip={selectedChip}
              kind={kind}
              onOverride={(points, note) => setOverride(selectedResult.id, points, note)}
            />
          ) : (
            <div className="rounded-lg border border-dashed border-thread p-4 text-sm text-ink-soft">
              <p className="font-display text-lg text-ink">How the scores work</p>
              <p className="mt-2">
                S 5, A 4, B 3, C 2, D 1 (A+ is 4.5). Each source is weighted: 1.0 for well-reasoned
                lists, 0.5 for thin ones. Tiers: S from 4.5, A from 3.75, B from 3.0, C from 2.0.
              </p>
              <p className="mt-2">
                A dotted outline means low confidence: under 2 weight of sources, or sources 2+
                tiers apart. Pick any entry to see the breakdown.
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
