/**
 * Route team builder: plan which units to recruit on each of the four Flame Lords' Part I
 * routes, by dragging unit chips onto route cards or toggling the route letters on a chip.
 */
import { useMemo, useState } from 'react';
import type { DragEvent } from 'react';

import {
  RecordLink,
  TextInput,
  SegmentedControl,
  Badge,
  Button,
  PageHeader,
  Portrait,
} from '../components/ui';
import type { Character, GameData } from '../data/types';
import { classNames } from '../lib/format';
import { ROUTE_NAMES } from '../lib/labels';
import {
  getRecruitmentRequirement,
  getRecruitingLords,
  isFixedRouteMember,
  canRecruitOnRoute,
  getFixedRouteMembers,
  autoAssignRoutes,
  getRouteCapacity,
  getLateJoiningCharacters,
  getPlacementSummary,
  FLAME_LORD_IDS,
  assignToRoute,
  getRouteMembers,
  describeRecruitmentRequirement,
  removeFromRoute,
  getPlannableCharacters,
} from '../lib/recruitment';
import type { RecruitmentPlan } from '../lib/recruitment';
import { updateRouteState } from '../lib/routeState';
import { navigate } from '../lib/router';
import { useApp } from '../state/AppProvider';

/** What is being dragged: a unit, and the route it is being dragged off (if any). */
interface DragPayload {
  id: string;
  from?: string;
}

interface StatusMessage {
  text: string;
  tone: 'ok' | 'bad';
}

type PoolFilter = 'unplaced' | 'few' | 'all';

type StartDrag = (
  event: DragEvent<HTMLElement>,
  payload: DragPayload,
  effectAllowed: DataTransfer['effectAllowed'],
) => void;

/** The route team builder page (`/builder`). */
export function BuilderPage() {
  const { data, full, profile, updateProfile } = useApp();
  const plan = profile.routePlan;
  const plannable = useMemo(() => getPlannableCharacters(data), [data]);
  const lateJoiners = useMemo(() => getLateJoiningCharacters(data), [data]);
  const summary = getPlacementSummary(plan, plannable);
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [message, setMessage] = useState<StatusMessage | null>(null);
  const [poolFilter, setPoolFilter] = useState<PoolFilter>('unplaced');
  const [query, setQuery] = useState('');

  // Falls back to the unfiltered data so spoiler-hidden lords still get a name and portrait.
  const findCharacter = (id: string) =>
    data.characters.find((character) => character.id === id) ??
    full.characters.find((character) => character.id === id);

  const updatePlan = (updater: (plan: RecruitmentPlan) => RecruitmentPlan) =>
    updateProfile((current) => ({
      ...current,
      routePlan: updater(current.routePlan),
    }));

  const placeUnit = (character: Character, lordId: string, fromLordId?: string) => {
    if (character.isFlameLord && character.id !== lordId) {
      setMessage({
        text: `${character.name} is a Flame Lord and only leads their own route.`,
        tone: 'bad',
      });
      return;
    }
    if (isFixedRouteMember(plannable, character.id, lordId)) {
      setMessage({
        text: `${character.name} is already on ${ROUTE_NAMES[lordId]}'s Path: they join automatically.`,
        tone: 'ok',
      });
      return;
    }
    const result = assignToRoute(plan, character, lordId, fromLordId);
    if (result.error) {
      setMessage({
        text: result.error,
        tone: 'bad',
      });
      return;
    }
    const isNewToRoute = !(plan[lordId] ?? []).includes(character.id);
    if (
      isNewToRoute &&
      getRouteMembers(plan, lordId, plannable).length >= getRouteCapacity(lordId)
    ) {
      setMessage({
        text: `${ROUTE_NAMES[lordId]}'s team is past ${getRouteCapacity(lordId)}, the Part II deployment limit.`,
        tone: 'bad',
      });
    } else {
      setMessage({
        text: `${character.name} → ${ROUTE_NAMES[lordId]}'s Path.`,
        tone: 'ok',
      });
    }
    updatePlan(() => result.plan);
  };

  const removeUnit = (characterId: string, lordId: string) =>
    updatePlan((current) => removeFromRoute(current, characterId, lordId));

  const getAssignedLords = (characterId: string) =>
    FLAME_LORD_IDS.filter((lordId) =>
      getRouteMembers(plan, lordId, plannable).includes(characterId),
    );

  // Units that are fixed members of every route that can recruit them: nothing to plan.
  const alwaysPlaced = plannable.filter(
    (character) =>
      !character.isFlameLord &&
      getRecruitingLords(character).every((lordId) =>
        isFixedRouteMember(plannable, character.id, lordId),
      ),
  );

  const trimmedQuery = query.trim();
  const poolUnits = plannable
    .filter((character) => !character.isFlameLord && !alwaysPlaced.includes(character))
    .filter((character) =>
      poolFilter === 'unplaced'
        ? getAssignedLords(character.id).length === 0
        : poolFilter === 'few'
          ? getRecruitingLords(character).length <= 2
          : true,
    )
    .filter(
      (character) =>
        !trimmedQuery || character.name.toLowerCase().includes(trimmedQuery.toLowerCase()),
    )
    .sort(
      (a, b) =>
        getRecruitingLords(a).length - getRecruitingLords(b).length || a.name.localeCompare(b.name),
    );

  const startDrag: StartDrag = (event, payload, effectAllowed) => {
    setDragging(payload);
    event.dataTransfer.setData('text/plain', JSON.stringify(payload));
    event.dataTransfer.effectAllowed = effectAllowed;
  };

  const endDrag = () => {
    setDragging(null);
    setDropTarget(null);
  };

  const handleDrop = (event: DragEvent<HTMLElement>, lordId: string) => {
    event.preventDefault();
    setDropTarget(null);
    const payload =
      dragging ??
      (() => {
        try {
          return JSON.parse(event.dataTransfer.getData('text/plain')) as DragPayload;
        } catch {
          return null;
        }
      })();
    setDragging(null);
    const character = payload && findCharacter(payload.id);
    if (character) placeUnit(character, lordId, payload.from);
  };

  /** Ring around the route card being hovered: green if the dragged unit can join it, red if not. */
  const getDropRingClass = (lordId: string) => {
    if (!dragging || dropTarget !== lordId) return '';
    const character = findCharacter(dragging.id);
    return character &&
      canRecruitOnRoute(character, lordId) &&
      !(character.isFlameLord && character.id !== lordId)
      ? 'ring-2 ring-[var(--moss)]'
      : 'ring-2 ring-[var(--madder)]';
  };

  const fillGaps = () => {
    const result = autoAssignRoutes(plan, plannable, data);
    updatePlan(() => result.plan);
    setMessage(
      result.leftover.length
        ? {
            text: `No room left for ${result.leftover.map((character) => character.name).join(', ')}.`,
            tone: 'bad',
          }
        : {
            text: 'Everyone has a route now.',
            tone: 'ok',
          },
    );
  };

  const clearAll = () => {
    updatePlan(() => ({}));
    setMessage(null);
  };

  const checkTeam = (lordId: string, memberIds: string[]) => {
    updateProfile((current) =>
      updateRouteState(current, lordId, (routeState) => ({
        ...routeState,
        team: memberIds,
      })),
    );
    navigate(`/team?route=${lordId}`);
  };

  return (
    <>
      <PageHeader
        title="Route team builder"
        sub="Plan all four Part I runs at once. Drag a unit onto a route, or tap the route letters on its chip. Each card shows what it takes to recruit them on that route, and units who can't join a route are refused. A unit like Seteth can go on every route that has him."
      />
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="min-w-[14rem] flex-1">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-ink">
              <span className="font-display text-2xl tabular">{summary.placed}</span>
              {' of '}
              {summary.total}
              {' units used at least once'}
            </span>
            <span className="text-ink-faint">
              +{lateJoiners.length}
              {' join everyone in Part III'}
            </span>
          </div>
          <div
            className="mt-1 h-2 overflow-hidden rounded-full bg-cloth-2"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={summary.total}
            aria-valuenow={summary.placed}
            aria-label="Units used"
          >
            <div
              className={classNames(
                'h-full',
                summary.placed === summary.total ? 'bg-moss' : 'bg-madder',
              )}
              style={{
                width: `${(summary.placed / Math.max(1, summary.total)) * 100}%`,
              }}
            />
          </div>
        </div>
        <Button tone="primary" disabled={summary.placed === summary.total} onClick={fillGaps}>
          Fill the gaps
        </Button>
        <Button onClick={clearAll} disabled={!Object.values(plan).some((ids) => ids.length)}>
          Clear all
        </Button>
      </div>
      <p
        aria-live="polite"
        className={classNames(
          'mb-4 min-h-6 text-sm',
          message?.tone === 'bad' ? 'text-madder' : 'text-moss',
        )}
      >
        {message?.text}
      </p>
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[300px_minmax(0,1fr)]">
        <section aria-label="Units to place" className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <SegmentedControl<PoolFilter>
              label="Show"
              value={poolFilter}
              onChange={setPoolFilter}
              options={[
                {
                  value: 'unplaced',
                  label: `Not used (${summary.unplaced.length})`,
                },
                {
                  value: 'few',
                  label: '1–2 routes',
                },
                {
                  value: 'all',
                  label: 'All',
                },
              ]}
            />
          </div>
          <TextInput
            placeholder="Find a unit"
            aria-label="Find a unit"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="mb-2 w-full"
          />
          {poolUnits.length === 0 ? (
            <p className="rounded-md border border-dashed border-thread px-3 py-6 text-center text-sm text-ink-soft">
              {poolFilter === 'unplaced' ? 'Everyone is on at least one route.' : 'No units match.'}
            </p>
          ) : (
            <ul className="max-h-[70vh] space-y-1 overflow-y-auto pr-1">
              {poolUnits.map((character) => (
                <UnitChip
                  key={character.id}
                  character={character}
                  plannable={plannable}
                  data={data}
                  assignedLords={getAssignedLords(character.id)}
                  onAdd={(lordId) => placeUnit(character, lordId)}
                  onRemove={(lordId) => removeUnit(character.id, lordId)}
                  startDrag={startDrag}
                  endDrag={endDrag}
                />
              ))}
            </ul>
          )}
        </section>
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {FLAME_LORD_IDS.map((lordId) => (
            <RouteCard
              key={lordId}
              lordId={lordId}
              plan={plan}
              plannable={plannable}
              data={data}
              findCharacter={findCharacter}
              ringClass={getDropRingClass(lordId)}
              onDragOver={() => setDropTarget(lordId)}
              onDragLeave={() => setDropTarget(null)}
              onDrop={(event) => handleDrop(event, lordId)}
              startDrag={startDrag}
              endDrag={endDrag}
              onRemove={(characterId) => removeUnit(characterId, lordId)}
              onCheckTeam={(memberIds) => checkTeam(lordId, memberIds)}
            />
          ))}
        </div>
      </div>
      <p className="mt-8 text-sm text-ink-soft">
        Green cards are already on that route: the lord, units who join automatically, and units no
        other route can recruit
        {alwaysPlaced.length
          ? ` (${alwaysPlaced.map((character) => character.name).join(', ')})`
          : ''}
        . They count toward the team size and can't be removed; bench them in Part II if you'd
        rather.
      </p>
      {lateJoiners.length > 0 && (
        <p className="mt-2 text-sm text-ink-soft">
          {'Joining everyone in Part III, no route needed: '}
          {lateJoiners.map((character) => character.name).join(', ')}.
        </p>
      )}
    </>
  );
}

interface UnitChipProps {
  character: Character;
  plannable: Character[];
  data: GameData;
  /** Lords whose route the unit is currently on. */
  assignedLords: string[];
  onAdd: (lordId: string) => void;
  onRemove: (lordId: string) => void;
  startDrag: StartDrag;
  endDrag: () => void;
}

/** A draggable unit in the pool, with one toggle button per route. */
function UnitChip({
  character,
  plannable,
  data,
  assignedLords,
  onAdd,
  onRemove,
  startDrag,
  endDrag,
}: UnitChipProps) {
  const recruitingLords = getRecruitingLords(character);
  return (
    <li
      draggable
      onDragStart={(event) => startDrag(event, { id: character.id }, 'copyMove')}
      onDragEnd={endDrag}
      className={classNames(
        'flex cursor-grab items-center gap-2 rounded-md border bg-cloth px-2 py-1.5',
        assignedLords.length ? 'border-thread' : 'border-madder/40',
      )}
    >
      <Portrait name={character.name} url={character.portrait?.url} size={28} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-ink">{character.name}</span>
        <span className="block text-xs text-ink-faint">
          {recruitingLords.length === 1
            ? `Only ${ROUTE_NAMES[recruitingLords[0]]}`
            : `${recruitingLords.length} routes`}
        </span>
      </span>
      <span className="flex gap-0.5">
        {FLAME_LORD_IDS.map((lordId) => {
          const routeName = ROUTE_NAMES[lordId];
          const joinsAutomatically = isFixedRouteMember(plannable, character.id, lordId);
          const canToggle = recruitingLords.includes(lordId) && !joinsAutomatically;
          const isAssigned = assignedLords.includes(lordId);
          return (
            <button
              type="button"
              disabled={!canToggle}
              aria-pressed={isAssigned}
              aria-label={
                joinsAutomatically
                  ? `Joins ${routeName}'s Path automatically`
                  : `${isAssigned ? 'Remove from' : 'Add to'} ${routeName}'s Path`
              }
              title={
                joinsAutomatically
                  ? `Joins ${routeName}'s Path automatically`
                  : canToggle
                    ? // canToggle implies the route can recruit them, so the requirement exists.
                      `${routeName}: ${describeRecruitmentRequirement(getRecruitmentRequirement(character, lordId, data)!, routeName)}`
                    : `Can't join ${routeName}'s Path`
              }
              onClick={() => (isAssigned ? onRemove(lordId) : onAdd(lordId))}
              className={classNames(
                'h-6 w-6 rounded font-display text-xs',
                joinsAutomatically
                  ? 'cursor-default bg-moss text-cloth'
                  : canToggle
                    ? isAssigned
                      ? 'bg-madder text-cloth'
                      : 'border border-thread text-ink-soft hover:border-madder'
                    : 'cursor-not-allowed text-ink-faint/40',
              )}
              key={lordId}
            >
              {routeName[0]}
            </button>
          );
        })}
      </span>
    </li>
  );
}

interface RouteCardProps {
  lordId: string;
  plan: RecruitmentPlan;
  plannable: Character[];
  data: GameData;
  findCharacter: (id: string) => Character | undefined;
  /** Drop-target highlight classes. */
  ringClass: string;
  onDragOver: () => void;
  onDragLeave: () => void;
  onDrop: (event: DragEvent<HTMLElement>) => void;
  startDrag: StartDrag;
  endDrag: () => void;
  onRemove: (characterId: string) => void;
  /** Opens the team checker with these members. */
  onCheckTeam: (memberIds: string[]) => void;
}

/** One route's team: a drop target listing its fixed and planned members. */
function RouteCard({
  lordId,
  plan,
  plannable,
  data,
  findCharacter,
  ringClass,
  onDragOver,
  onDragLeave,
  onDrop,
  startDrag,
  endDrag,
  onRemove,
  onCheckTeam,
}: RouteCardProps) {
  const routeName = ROUTE_NAMES[lordId];
  const lord = findCharacter(lordId);
  const memberIds = getRouteMembers(plan, lordId, plannable);
  const fixedReasons = new Map(
    getFixedRouteMembers(plannable, lordId).map((member) => [member.id, member.why]),
  );
  const capacity = getRouteCapacity(lordId);
  const members = memberIds.map((id) => {
    const character = findCharacter(id);
    return {
      id,
      character,
      requirement: character ? getRecruitmentRequirement(character, lordId, data) : null,
    };
  });
  const renownNeeded = Math.max(0, ...members.map((member) => member.requirement?.renown ?? 0));

  return (
    <section
      aria-label={`${routeName}'s Path team`}
      onDragOver={(event) => {
        event.preventDefault();
        onDragOver();
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onDragLeave();
      }}
      onDrop={onDrop}
      className={classNames(
        'flex min-w-0 flex-col rounded-lg border border-thread bg-cloth/60 p-3',
        ringClass,
      )}
    >
      <header className="mb-2 flex items-center gap-2">
        <Portrait name={lord?.name ?? lordId} url={lord?.portrait?.url} size={36} />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg leading-tight text-ink">
            {routeName}'s Path
          </span>
          <span
            className={classNames(
              'block text-xs tabular',
              memberIds.length > capacity ? 'text-madder' : 'text-ink-faint',
            )}
          >
            {memberIds.length}
            {' / '}
            {capacity}
            {' for Part II'}
            {renownNeeded ? ` \xB7 Renown ${renownNeeded} needed` : ''}
          </span>
        </span>
      </header>
      <ul className="flex-1 space-y-1.5">
        {members.map(({ id, character, requirement }) => {
          if (!character) return null;
          const isLord = id === lordId;
          const fixedReason = fixedReasons.get(id);
          return (
            <li
              draggable={!fixedReason}
              onDragStart={(event) => startDrag(event, { id, from: lordId }, 'move')}
              onDragEnd={endDrag}
              className={classNames(
                'rounded-md border px-2 py-1.5 text-sm',
                isLord
                  ? 'border-weld/50 bg-cloth'
                  : fixedReason
                    ? 'border-moss/40 bg-moss/10'
                    : 'cursor-grab border-thread bg-cloth',
              )}
              key={id}
            >
              <div className="flex items-center gap-2">
                <RecordLink
                  type="character"
                  id={character.id}
                  className="min-w-0 flex-1 truncate font-medium"
                >
                  {character.name}
                </RecordLink>
                {fixedReason ? (
                  <Badge
                    tone={fixedReason === 'lord' ? 'weld' : 'moss'}
                    title={
                      fixedReason === 'only'
                        ? "Can't be recruited on any other route"
                        : fixedReason === 'auto'
                          ? 'Joins this army no matter what'
                          : undefined
                    }
                  >
                    {fixedReason === 'lord'
                      ? 'Lord'
                      : fixedReason === 'auto'
                        ? 'Auto'
                        : 'Only here'}
                  </Badge>
                ) : (
                  <button
                    type="button"
                    aria-label={`Remove ${character.name} from ${routeName}'s Path`}
                    onClick={() => onRemove(id)}
                    className="text-ink-faint hover:text-madder"
                  >
                    ×
                  </button>
                )}
              </div>
              {requirement && !isLord && fixedReason !== 'auto' && (
                <p
                  className={classNames(
                    'text-xs',
                    requirement.auto ? 'text-moss' : 'text-ink-soft',
                  )}
                >
                  {describeRecruitmentRequirement(requirement, routeName)}
                  {requirement.missable && (
                    <span className="ml-1">
                      <Badge tone="madder">Missable</Badge>
                    </span>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {memberIds.length === fixedReasons.size && (
        <p className="mt-2 rounded-md border border-dashed border-thread px-2 py-4 text-center text-xs text-ink-faint">
          Drop units here
        </p>
      )}
      <button
        type="button"
        onClick={() => onCheckTeam(memberIds)}
        className="mt-3 text-left text-sm text-woad underline"
      >
        Check this team
      </button>
    </section>
  );
}
