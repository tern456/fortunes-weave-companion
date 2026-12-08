/**
 * Implementations of the assistant's tools. Each one reads the (spoiler-filtered) game data
 * and the active playthrough from an `AssistantContext` and returns a compact, JSON-friendly
 * result with citations for the records it used.
 */
import type {
  Ability,
  Character,
  CombatArt,
  GameClass,
  GameData,
  Gift,
  Item,
  Quest,
  Spell,
  Weapon,
} from '../../data/types';
import {
  isCharacterOnRoute,
  scoreClassFit,
  getMagicListRatings,
  getClassRestriction,
} from '../classFit';
import { forecastCombat } from '../combat';
import { findLearners } from '../learnsets';
import { getRouteCapacity } from '../recruitment';
import { rankSearchResults, matchScore, buildSearchIndex } from '../search';
import type { SearchDoc } from '../search';
import { getGiftPreferences, getSupportPartners } from '../supports';
import { analyzeTeam } from '../team';
import type { RouteState } from '../userState';
import { citationsFor, pickDefined, resolveRecord, slugify, ToolInputError } from './records';
import { ENTRY_KINDS, SKILL_KEYS, STAT_KEYS } from './toolDefinitions';
import type { AssistantContext, ToolHandler, ToolInput, ToolName } from './types';

type EntryCollection =
  'spells' | 'combatArts' | 'weapons' | 'items' | 'abilities' | 'quests' | 'gifts';

type EntryRecord = Spell | CombatArt | Weapon | Item | Ability | Quest | Gift;

/** Game-data collection behind each `get_entry` kind. */
const ENTRY_COLLECTIONS: Partial<Record<string, EntryCollection>> = {
  spell: 'spells',
  art: 'combatArts',
  weapon: 'weapons',
  item: 'items',
  ability: 'abilities',
  quest: 'quests',
  gift: 'gifts',
};

/** A record as listed by `search_game_data`: the app's search index plus abilities and gifts. */
type AssistantSearchDoc = Omit<SearchDoc, 'type'> & {
  type: SearchDoc['type'] | 'ability' | 'gift';
};

/** A stat block the damage calculator can use. */
type CombatStats = Record<string, number>;

/** Stats used for a generic enemy, or for a character with no published stats. */
const PLACEHOLDER_STATS: CombatStats = {
  hp: 30,
  str: 12,
  mag: 4,
  spd: 9,
  dex: 9,
  def: 8,
  res: 4,
  lck: 6,
  bld: 5,
};

/** Builds every tool handler, bound to one snapshot of the app state. */
export function createToolHandlers(context: AssistantContext): Record<ToolName, ToolHandler> {
  const { data, full, profile } = context;
  const route = profile.route;
  // Routes the player hasn't touched yet have no state.
  const routeState: RouteState | undefined = profile.routeState[route];
  const progress = profile.progress[route] ?? { part: 1, chapter: 1 };

  const nameOf = (characterId: string) =>
    data.characters.find((character) => character.id === characterId)?.name ?? null;
  const knownCharacterIds = new Set(data.characters.map((character) => character.id));
  const fallenIds = new Set(
    profile.fallen.filter((entry) => entry.route === route).map((entry) => entry.characterId),
  );
  // The lord is always on the roster, along with everyone recruited or recorded.
  const rosterIds = [
    ...new Set([route, ...(routeState?.recruited ?? []), ...Object.keys(routeState?.roster ?? {})]),
  ].filter((id) => knownCharacterIds.has(id));

  const rosterEntry = (characterId: string) => routeState?.roster[characterId] ?? null;
  const recordedStats = (characterId: string) => {
    const stats = Object.fromEntries(
      Object.entries(rosterEntry(characterId)?.stats ?? {}).filter(([, value]) => value != null),
    ) as Record<string, number>;
    return Object.keys(stats).length ? stats : null;
  };
  const classById = (classId: string | null | undefined) =>
    classId ? (data.classes.find((cls) => cls.id === classId) ?? null) : null;
  const currentClassOf = (character: Character) =>
    classById(rosterEntry(character.id)?.classId) ?? classById(character.startingClass);
  const spellOrArtName = (id: string | null | undefined) =>
    data.spells.find((spell) => spell.id === id)?.name ??
    data.combatArts.find((art) => art.id === id)?.name ??
    null;

  /** Characters in a `find_units` / `rank_units_for_class` scope (guests excluded). */
  const charactersInScope = (scope: unknown): Character[] => {
    if (scope === 'my_roster')
      return rosterIds
        .map((id) => data.characters.find((character) => character.id === id))
        .filter((character): character is Character => Boolean(character));
    const nonGuests = data.characters.filter((character) => !character.isGuest);
    return scope === 'recruitable_on_route'
      ? nonGuests.filter(
          (character) => isCharacterOnRoute(character, route) && !rosterIds.includes(character.id),
        )
      : nonGuests;
  };

  const buildSearchDocs = (gameData: GameData): AssistantSearchDoc[] =>
    [
      ...buildSearchIndex(gameData),
      ...gameData.abilities.map((ability): AssistantSearchDoc => ({
        type: 'ability',
        id: ability.id,
        name: ability.name,
        keys: [],
        hint: 'Ability',
      })),
      ...gameData.gifts.map((gift): AssistantSearchDoc => ({
        type: 'gift',
        id: gift.id,
        name: gift.name,
        keys: [],
        hint: gift.category ? `Gift (${gift.category})` : 'Gift',
      })),
    ].filter((doc) => doc.type !== 'skill');
  const searchDocs = buildSearchDocs(data);
  // Unfiltered docs, only used to tell the model that a shielded record matched.
  const allSearchDocs = context.spoiler.mode === 'all' ? [] : buildSearchDocs(full);

  return {
    get_my_playthrough: () => ({
      ok: true,
      data: {
        route,
        part: progress.part,
        chapter: progress.chapter,
        difficulty: profile.difficulty,
        mode: profile.mode,
        renown: routeState?.renown ?? null,
        licenses: routeState?.licenses ?? {},
        inGameDate: routeState?.date ?? null,
        recruited: rosterIds.map((id) => {
          const entry = rosterEntry(id);
          return {
            id,
            name: nameOf(id),
            level: entry?.level ?? null,
            class: entry?.classId ? (classById(entry.classId)?.name ?? entry.classId) : null,
            plannedClass: entry?.plannedClass
              ? (classById(entry.plannedClass)?.name ?? null)
              : null,
            certified: (entry?.certified ?? []).map(
              (classId) => classById(classId)?.name ?? classId,
            ),
            mastered: (entry?.mastered ?? []).map((classId) => classById(classId)?.name ?? classId),
            stats: recordedStats(id),
          };
        }),
        fallen: profile.fallen
          .filter((entry) => entry.route === route && knownCharacterIds.has(entry.characterId))
          .map((entry) => ({
            id: entry.characterId,
            name: nameOf(entry.characterId),
            chapter: entry.chapter,
            killedBy: entry.killedBy,
          })),
        team: (routeState?.team ?? []).filter((id) => knownCharacterIds.has(id)),
        finishedRoutes: profile.finishedRoutes,
        spoilerShield:
          context.spoiler.mode === 'progress' ? 'on (only what this progress has unlocked)' : 'off',
        hiddenByShield: context.hidden ?? {},
      },
      citations: [],
    }),

    search_game_data: (input) => {
      const kinds = Array.isArray(input.kinds) ? new Set(input.kinds.map(String)) : null;
      const limit = Math.max(1, Math.min(15, Number(input.limit) || 8));
      const query = String(input.query ?? '').trim();
      if (!query) throw new ToolInputError('query is required.');

      const candidates = kinds ? searchDocs.filter((doc) => kinds.has(doc.type)) : searchDocs;
      // Ranking only reads names and keys, so the extra kinds are safe to pass.
      const matches = rankSearchResults(candidates as SearchDoc[], query, limit);
      const visibleKeys = new Set(searchDocs.map((doc) => `${doc.type}:${doc.id}`));
      const hiddenMatchCount = allSearchDocs.filter(
        (doc) =>
          !visibleKeys.has(`${doc.type}:${doc.id}`) &&
          (!kinds || kinds.has(doc.type)) &&
          matchScore(query.toLowerCase(), doc.name) >= 60,
      ).length;
      const result: {
        results: { id: string; kind: string; name: string; hint: string }[];
        hidden?: { reason: 'spoiler_shield'; matches: number; note: string };
      } = {
        results: matches.map((match) => ({
          id: match.doc.id,
          kind: match.doc.type,
          name: match.doc.name,
          hint: match.doc.hint,
        })),
      };
      if (hiddenMatchCount)
        result.hidden = {
          reason: 'spoiler_shield',
          matches: hiddenMatchCount,
          note: "Something matching this name is past the player's progress.",
        };
      return { ok: true, data: result, citations: [] };
    },

    get_character: (input) => {
      const resolved = resolveRecord(
        data.characters,
        full.characters,
        input.characterId,
        'character',
        context.spoiler,
      );
      if ('result' in resolved) return resolved.result;
      const character = resolved.rec;
      const entry = rosterEntry(character.id);
      const learnset = Object.fromEntries(
        Object.entries(character.learnset).map(([skill, entries]) => [
          skill,
          entries
            .map((learned) => ({
              rank: learned.rank,
              id: learned.spell ?? learned.art ?? learned.ability ?? null,
              name:
                learned.spell || learned.art
                  ? spellOrArtName(learned.spell ?? learned.art)
                  : (learned.ability ?? null),
              verified: learned.status === 'verified',
            }))
            .filter((learned) => learned.name),
        ]),
      );
      const gifts = getGiftPreferences(data, character.id);
      const fallen = fallenIds.has(character.id);
      return {
        ok: true,
        data: {
          ...pickDefined(character, [
            'id',
            'name',
            'gender',
            'faction',
            'isGuest',
            'isFlameLord',
            'startingClassName',
            'startingLevel',
            'baseStats',
            'growths',
            'skills',
            'personalAbility',
            'canRide',
            'role',
            'notes',
            'levelAbilities',
            'birthday',
          ]),
          routes: character.routes,
          recruitmentOnRoute: character.recruitment?.[route] ?? null,
          laterRecruitment: character.laterRecruitment,
          learnset,
          likedGifts: gifts.liked.map((gift) => gift.name),
          supports: getSupportPartners(data, character.id).map((support) => ({
            partner: nameOf(support.partner) ?? support.partner,
            max: support.max,
            pairedEnding: support.pair.pairedEnding === true,
          })),
          tierConsensus: context.characterConsensus.get(character.id)?.finalTier ?? null,
          spellListRatings: getMagicListRatings(character.id, context.votes).map((rating) => ({
            source: rating.site,
            letter: rating.letter,
            note: 'rates the spell list only',
          })),
          playthrough: entry
            ? {
                recruited: rosterIds.includes(character.id),
                fallen,
                level: entry.level,
                class: classById(entry.classId)?.name ?? entry.classId,
                ranks: entry.ranks,
                stats: entry.stats,
                certified: entry.certified,
                mastered: entry.mastered,
              }
            : {
                recruited: rosterIds.includes(character.id),
                fallen,
              },
        },
        citations: citationsFor(character),
      };
    },

    get_class: (input) => {
      const resolved = resolveRecord(
        data.classes,
        full.classes,
        input.classId,
        'class',
        context.spoiler,
      );
      if ('result' in resolved) return resolved.result;
      const cls = resolved.rec;
      const consensus = context.classConsensus.get(cls.id);
      return {
        ok: true,
        data: {
          ...pickDefined(cls, [
            'id',
            'name',
            'tier',
            'group',
            'unitTypes',
            'weaponSkills',
            'otherSkills',
            'abilities',
            'mastery',
            'growthModifiers',
            'unlock',
            'exam',
            'notes',
          ]),
          tierConsensus: consensus
            ? {
                grade: consensus.finalTier,
                score: consensus.final,
                lowConfidence: consensus.lowConfidence,
              }
            : null,
        },
        citations: citationsFor(cls),
      };
    },

    get_entry: (input) => {
      const kind = String(input.kind);
      const collection = ENTRY_COLLECTIONS[kind];
      if (!collection)
        throw new ToolInputError(`Unknown kind '${kind}'. Use one of ${ENTRY_KINDS.join(', ')}.`);
      const visible: EntryRecord[] = data[collection];
      const all: EntryRecord[] = full[collection];
      const resolved = resolveRecord(visible, all, input.id, kind, context.spoiler);
      if ('result' in resolved) return resolved.result;
      const record = resolved.rec;
      const {
        sources: _sources,
        verified: _verified,
        spoiler: _spoiler,
        portrait: _portrait,
        ...fields
      } = record as EntryRecord & { portrait?: unknown };
      const entry: Record<string, unknown> = { ...fields };

      if (kind === 'spell' || kind === 'art')
        entry.learnedBy = findLearners(data, record.id).map((learner) => ({
          id: learner.characterId,
          name: nameOf(learner.characterId),
          skill: learner.skill,
          rank: learner.rank,
          routes: learner.routes,
          verified: learner.status === 'verified',
        }));
      if (kind === 'quest') {
        const quest = record as Quest;
        const onActiveRoute = quest.routes.length === 0 || quest.routes.includes(route);
        entry.onActiveRoute = onActiveRoute;
        entry.missableOnActiveRoute = onActiveRoute ? quest.missable : null;
        entry.unlocksCharacters = quest.unlocksCharacters.filter((id) => knownCharacterIds.has(id));
        entry.done = (routeState?.questsDone ?? []).includes(record.id);
      }
      if (kind === 'gift') {
        const gift = record as Gift;
        entry.likedBy = gift.likedBy.map((id) => nameOf(id)).filter(Boolean);
        entry.dislikedBy = gift.dislikedBy.map((id) => nameOf(id)).filter(Boolean);
      }
      return { ok: true, data: entry, citations: citationsFor(record) };
    },

    find_units: (input) => {
      const strongIn: string[] = Array.isArray(input.strongIn) ? input.strongIn.map(String) : [];
      const notWeakIn: string[] = Array.isArray(input.notWeakIn) ? input.notWeakIn.map(String) : [];
      for (const skill of [...strongIn, ...notWeakIn])
        if (!SKILL_KEYS.includes(skill))
          throw new ToolInputError(`Unknown skill '${skill}'. Use ${SKILL_KEYS.join(', ')}.`);
      const minGrowth = (
        input.minGrowth && typeof input.minGrowth == 'object' ? input.minGrowth : {}
      ) as Record<string, unknown>;
      for (const stat of Object.keys(minGrowth))
        if (!STAT_KEYS.includes(stat))
          throw new ToolInputError(`Unknown stat '${stat}'. Use ${STAT_KEYS.join(', ')}.`);
      const excludeFallen = input.excludeFallen !== false;
      const limit = Math.max(1, Math.min(20, Number(input.limit) || 10));

      let learnedId: string | null = null;
      if (input.learnsSpellOrArt) {
        const resolved = resolveRecord<Spell | CombatArt>(
          [...data.spells, ...data.combatArts],
          [...full.spells, ...full.combatArts],
          input.learnsSpellOrArt,
          'spell or art',
          context.spoiler,
        );
        if ('result' in resolved) return resolved.result;
        learnedId = resolved.rec.id;
      }
      const learnersById = learnedId
        ? new Map(findLearners(data, learnedId).map((learner) => [learner.characterId, learner]))
        : null;

      const units: {
        id: string;
        name: string;
        reasons: string[];
        recruitment?: unknown;
        inMyRoster?: boolean;
      }[] = [];
      const listed: Character[] = [];
      const candidates =
        input.includeGuests && input.scope !== 'my_roster'
          ? [
              ...charactersInScope(input.scope),
              ...data.characters.filter((character) => character.isGuest),
            ]
          : charactersInScope(input.scope);
      let matchCount = 0;

      for (const character of candidates) {
        if (excludeFallen && fallenIds.has(character.id)) continue;
        const reasons: string[] = [];
        const strengths = character.skills.strengths ?? [];
        const weaknesses = character.skills.weaknesses ?? [];
        if (strongIn.length) {
          if (!strongIn.every((skill) => strengths.includes(skill))) continue;
          reasons.push(`strong in ${strongIn.join(', ')}`);
        }
        if (notWeakIn.length) {
          if (notWeakIn.some((skill) => weaknesses.includes(skill))) continue;
          reasons.push(`not weak in ${notWeakIn.join(', ')}`);
        }
        if (learnersById) {
          const learner = learnersById.get(character.id);
          if (!learner) continue;
          reasons.push(
            `learns ${spellOrArtName(learnedId)} at ${learner.skill} ${learner.rank ?? '?'}${learner.status === 'verified' ? '' : ' (unverified)'}`,
          );
        }
        let meetsGrowths = true;
        for (const [stat, minimum] of Object.entries(minGrowth)) {
          const growth = character.growths?.[stat];
          if (growth == null || growth < Number(minimum)) meetsGrowths = false;
          else reasons.push(`${stat} growth ${growth}%`);
        }
        if (!meetsGrowths) continue;
        if (typeof input.canRide == 'boolean') {
          if (character.canRide == null || character.canRide !== input.canRide) continue;
          reasons.push(input.canRide ? 'can ride' : "can't ride");
        }
        // Count every match, but only list up to `limit`.
        matchCount++;
        if (units.length >= limit) continue;
        const unit: (typeof units)[number] = {
          id: character.id,
          name: character.name,
          reasons,
        };
        if (input.scope === 'recruitable_on_route')
          unit.recruitment =
            character.recruitment?.[route] ??
            (character.laterRecruitment ? { later: character.laterRecruitment } : null);
        if (input.scope !== 'my_roster' && rosterIds.includes(character.id)) unit.inMyRoster = true;
        units.push(unit);
        listed.push(character);
      }
      return {
        ok: true,
        data: {
          scope: input.scope ?? 'all_available',
          route,
          matches: matchCount,
          units,
        },
        citations: citationsFor(...listed),
      };
    },

    rank_units_for_class: (input) => {
      const resolved = resolveRecord(
        data.classes,
        full.classes,
        input.classId,
        'class',
        context.spoiler,
      );
      if ('result' in resolved) return resolved.result;
      const cls = resolved.rec;
      const scope = input.scope === 'all_available' ? 'all_available' : 'my_roster';
      const limit = Math.max(1, Math.min(15, Number(input.limit) || 5));
      const ranked = charactersInScope(scope)
        .filter((character) => !fallenIds.has(character.id) && !character.isGuest)
        .map((character) => ({
          character,
          fit: scoreClassFit(character, cls, {
            classConsensus: context.classConsensus,
            votes: context.votes,
            overrides: context.fitOverrides,
          }),
          blocked: getClassRestriction(character, cls),
        }))
        .filter((row) => !row.blocked && row.fit.score != null)
        .sort((a, b) => (b.fit.score as number) - (a.fit.score as number))
        .slice(0, limit);
      return {
        ok: true,
        data: {
          class: cls.name,
          scope,
          note:
            scope === 'my_roster' && rosterIds.length <= 1
              ? 'Only the lord is recorded in this playthrough so far; try scope all_available.'
              : undefined,
          units: ranked.map(({ character, fit }) => ({
            id: character.id,
            name: character.name,
            scoreOutOf5: Math.round((fit.score as number) * 100) / 100,
            grade: fit.tier,
            partial: fit.partial,
            why: Object.values(fit.parts)
              .flatMap((part) => part.detail ?? [])
              .slice(0, 4),
            bestClassVotes: fit.votes.map((vote) => `${vote.source}: ${vote.text}`).slice(0, 4),
            playerOverride: fit.override?.note ?? null,
          })),
        },
        citations: citationsFor(cls, ...ranked.map((row) => row.character)),
      };
    },

    check_team: (input) => {
      const unitIds = (
        Array.isArray(input.unitIds) && input.unitIds.length
          ? input.unitIds.map(slugify)
          : (routeState?.team ?? [])
      ).filter((id) => knownCharacterIds.has(id));
      if (!unitIds.length)
        return {
          ok: false,
          error:
            'No team saved and no unitIds given. Name some units, or save a team in the Team analyzer.',
          citations: [],
        };
      // Ids are already filtered to known characters, so the lookup always succeeds.
      const teamMember = (id: string) => ({
        ch: data.characters.find((character) => character.id === id) as Character,
        cls: classById(rosterEntry(id)?.plannedClass) ?? classById(rosterEntry(id)?.classId),
      });
      const members = unitIds.map(teamMember);
      const analysis = analyzeTeam(members, data);
      const gapTexts = new Set(analysis.gaps.map((gap) => gap.text));
      const suggestedFills = rosterIds
        .filter((id) => !unitIds.includes(id) && !fallenIds.has(id))
        .map((id) => {
          const gapsWithUnit = new Set(
            analyzeTeam([...members, teamMember(id)], data).gaps.map((gap) => gap.text),
          );
          return {
            id,
            name: nameOf(id),
            fixes: [...gapTexts].filter((text) => !gapsWithUnit.has(text)),
          };
        })
        .filter((fill) => fill.fixes.length)
        .sort((a, b) => b.fixes.length - a.fixes.length)
        .slice(0, 5);
      const namesOf = (ids: string[]) => ids.map((id) => nameOf(id));
      const deploymentLimit = getRouteCapacity(route);
      return {
        ok: true,
        data: {
          size: analysis.size,
          units: members.map((member) => ({
            id: member.ch.id,
            name: member.ch.name,
            class: member.cls?.name ?? 'class not set (uses skill strengths)',
          })),
          deploymentLimit,
          overLimit: unitIds.length > deploymentLimit,
          weapons: analysis.weapons.map((group) => ({
            weapon: group.label,
            units: namesOf(group.ids),
          })),
          roles: analysis.roles.map((group) => ({ role: group.label, units: namesOf(group.ids) })),
          answers: analysis.answers.map((group) => ({
            against: group.label,
            units: namesOf(group.ids),
          })),
          movement: analysis.movement,
          gaps: analysis.gaps,
          suggestedFillsFromRoster: suggestedFills,
        },
        citations: citationsFor(...members.map((member) => member.ch)),
      };
    },

    simulate_combat: (input) => {
      const cited: (Character | GameClass | Weapon | Spell)[] = [];

      const resolveWeapon = (weaponOrSpellId: unknown): Weapon | Spell | null => {
        if (!weaponOrSpellId) return null;
        const resolved = resolveRecord<Weapon | Spell>(
          [...data.weapons, ...data.spells],
          [...full.weapons, ...full.spells],
          String(weaponOrSpellId).replace(/^spell:/, ''),
          'weapon or spell',
          context.spoiler,
        );
        if ('result' in resolved)
          throw new ToolInputError(
            resolved.result.hidden
              ? "That weapon or spell is past the player's progress."
              : `No weapon or spell '${String(weaponOrSpellId)}'. Try search_game_data with kinds ["weapon","spell"].`,
          );
        const weapon = resolved.rec;
        if (weapon.might == null)
          throw new ToolInputError(
            `${weapon.name} has no published Might, so the calculator can't use it yet.`,
          );
        if ('category' in weapon && weapon.category !== 'attack')
          throw new ToolInputError(`${weapon.name} isn't an attack spell.`);
        cited.push(resolved.rec);
        return weapon;
      };

      /** Builds one side of the exchange from the model's attacker/defender object. */
      const buildCombatant = (side: unknown, label: string) => {
        if (!side || typeof side != 'object') throw new ToolInputError(`${label} is required.`);
        const spec = side as ToolInput;
        const stats: CombatStats = { ...PLACEHOLDER_STATS };
        let statSource = 'generic placeholder numbers';
        let unitTypes: string[] = Array.isArray(spec.unitTypes) ? spec.unitTypes.map(String) : [];
        let name = label;
        let cls = spec.classId ? classById(slugify(spec.classId)) : null;

        if (spec.characterId) {
          const resolved = resolveRecord(
            data.characters,
            full.characters,
            spec.characterId,
            'character',
            context.spoiler,
          );
          if ('result' in resolved)
            throw new ToolInputError(
              resolved.result.hidden
                ? `${label} is past the player's progress.`
                : resolved.result.error,
            );
          const character = resolved.rec;
          cited.push(character);
          name = character.name;
          const recorded = recordedStats(character.id);
          const source = recorded ?? character.baseStats;
          if (source)
            for (const stat of Object.keys(PLACEHOLDER_STATS)) {
              const value = source[stat];
              if (value != null) stats[stat] = value;
            }
          statSource = recorded
            ? 'your recorded stats'
            : character.baseStats
              ? 'base stats'
              : 'no stats published (generic placeholder numbers)';
          cls = cls ?? currentClassOf(character);
        }
        if (spec.stats && typeof spec.stats == 'object') {
          for (const [stat, value] of Object.entries(spec.stats))
            if (stat in PLACEHOLDER_STATS && Number.isFinite(Number(value)))
              stats[stat] = Number(value);
          if (!spec.characterId) statSource = 'given stats';
        }
        if (cls) {
          cited.push(cls);
          unitTypes = unitTypes.length ? unitTypes : cls.unitTypes;
        }
        return {
          fighter: {
            name,
            stats,
            weapon: resolveWeapon(spec.weaponOrSpellId),
            unitTypes: unitTypes.length ? unitTypes : ['infantry'],
          },
          statSource,
          cls: cls?.name ?? null,
        };
      };

      const attacker = buildCombatant(input.attacker, 'Attacker');
      const defender = buildCombatant(input.defender, 'Defender');
      const outcome = forecastCombat(attacker.fighter, defender.fighter, {
        asMode: 'add',
        distance: Number(input.distance) === 2 ? 2 : 1,
      });
      const exchangeFields = (side: (typeof outcome)['attacker']) =>
        pickDefined(side, [
          'as',
          'canAttack',
          'doubles',
          'damage',
          'hit',
          'crit',
          'effective',
          'maxDamage',
          'expected',
        ]);
      return {
        ok: true,
        data: {
          attacker: {
            name: attacker.fighter.name,
            weapon: attacker.fighter.weapon?.name ?? 'unarmed',
            class: attacker.cls,
            stats: attacker.fighter.stats,
            statSource: attacker.statSource,
            ...exchangeFields(outcome.attacker),
          },
          defender: {
            name: defender.fighter.name,
            weapon: defender.fighter.weapon?.name ?? 'unarmed',
            class: defender.cls,
            stats: defender.fighter.stats,
            statSource: defender.statSource,
            ...exchangeFields(outcome.defender),
          },
          killChancePercent: outcome.killChance,
          notes: outcome.notes,
          attackSpeedFormula:
            "Spd + Bld − weight (the app's default; the Damage calculator can compare the other reading)",
          unconfirmedFormulas: data.rules.combat.formulas
            .filter((formula) => !formula.confirmed)
            .map((formula) => formula.formula),
        },
        citations: citationsFor(...cited),
      };
    },

    get_gift_suggestions: (input) => {
      const resolved = resolveRecord(
        data.characters,
        full.characters,
        input.characterId,
        'character',
        context.spoiler,
      );
      if ('result' in resolved) return resolved.result;
      const character = resolved.rec;
      const gifts = getGiftPreferences(data, character.id);
      const giftSummary = (gift: Gift) => ({
        id: gift.id,
        name: gift.name,
        category: gift.category,
        obtain: gift.obtain,
        price: gift.price,
        verified: gift.verified,
      });
      const preferences =
        data.rules.giftPrefs.find((prefs) => prefs.character === character.id) ?? null;
      return {
        ok: true,
        data: {
          character: character.name,
          likes: gifts.liked.map(giftSummary),
          maybeLikes: gifts.unsure.map(giftSummary),
          dislikes: gifts.disliked.map(giftSummary),
          generalLikes: character.likes ?? [],
          giftPreferences: preferences
            ? { likes: preferences.likes, dislikes: preferences.dislikes }
            : null,
          supports: getSupportPartners(data, character.id).map((support) => ({
            partner: nameOf(support.partner) ?? support.partner,
            max: support.max,
            pairedEnding: support.pair.pairedEnding === true,
            reached: profile.supports[support.pair.id] ?? null,
          })),
        },
        citations: citationsFor(character, ...gifts.liked, ...gifts.unsure, ...gifts.disliked),
      };
    },
  };
}
