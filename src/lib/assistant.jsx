import { Cs, ci, df, oi } from './classFit';
import { Mc } from './combat';
import { Bl } from './learnsets';
import { Xi } from './recruitment';
import { kc, wc, yc } from './search';
import { Jm } from './spoilers';
import { ar, tr } from './supports';
import { Tl } from './team';
var pf = ['hp', 'str', 'mag', 'spd', 'dex', 'def', 'res', 'lck', 'cha', 'bld'];
var zc = [
  'swords',
  'spears',
  'axes',
  'bows',
  'gauntlets',
  'blackMagic',
  'whiteMagic',
  'infantry',
  'riding',
  'flying',
  'heavyArmor',
  'authority',
];
var gf = ['spell', 'art', 'weapon', 'item', 'ability', 'quest', 'gift'];
var Ww = (e, t) => ({
  type: 'object',
  description: e,
  properties: Object.fromEntries(
    pf.map((a) => [
      a,
      {
        type: 'integer',
        minimum: 0,
        ...(t
          ? {
              maximum: t,
            }
          : {}),
      },
    ]),
  ),
  additionalProperties: false,
});
export var Gc = [
  {
    name: 'get_my_playthrough',
    description:
      "The player's active playthrough: route, part and chapter, Renown, difficulty and mode, recruited units with current class, level, certified and mastered classes, fallen units, the saved team and finished Part I routes. Call this first for anything about 'my' units, team or progress, or when the answer depends on route or chapter.",
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'search_game_data',
    description:
      "Fuzzy search across characters, classes, spells, combat arts, weapons, items, abilities, quests and gifts. Use it to turn a name the player typed (typos, nicknames) into an id before calling a get_* tool. Returns id, kind, name and a one-line hint only. Records past the player's progress are left out.",
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: "Name or keywords, e.g. 'swordmaster' or 'bolganone'.",
        },
        kinds: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['character', 'class', ...gf],
          },
          description: 'Optional. Limit to these kinds.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 15,
          default: 8,
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_character',
    description:
      'One character: base stats, growths, skill strengths and weaknesses, personal ability, recruitment on the active route, spell-list ratings, spell/art learnset, liked gifts, supports, sources and verified flag. If recruited, also their level, class, ranks and recorded stats from the playthrough. Use an id from search_game_data.',
    inputSchema: {
      type: 'object',
      properties: {
        characterId: {
          type: 'string',
          description: "e.g. 'alexandra'",
        },
      },
      required: ['characterId'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_class',
    description:
      'One class: tier, unit types, weapon and skill boosts, class abilities, mastery ability, growth modifiers, unlock (exam, License, Renown, routes), sources and verified flag.',
    inputSchema: {
      type: 'object',
      properties: {
        classId: {
          type: 'string',
          description: "e.g. 'swordmaster', 'war-monk'",
        },
      },
      required: ['classId'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_entry',
    description:
      "A spell, combat art, weapon, item, ability, quest or gift. Spells and arts also list who learns them, at which rank and on which routes. Quests include what they unlock and whether they're missable on the active route.",
    inputSchema: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: [...gf],
        },
        id: {
          type: 'string',
          description: "e.g. 'bolganone', 'iron-sword'",
        },
      },
      required: ['kind', 'id'],
      additionalProperties: false,
    },
  },
  {
    name: 'find_units',
    description:
      "Filter characters by criteria for 'who' questions: strong with spears, learns a spell, can ride, still recruitable on this route. Filters are ANDed. Returns short rows (id, name, reasons), not full records.",
    inputSchema: {
      type: 'object',
      properties: {
        scope: {
          type: 'string',
          enum: ['my_roster', 'recruitable_on_route', 'all_available'],
          description:
            'my_roster = recruited; recruitable_on_route = not yet recruited but on the active route; all_available = everyone in spoiler range.',
          default: 'all_available',
        },
        strongIn: {
          type: 'array',
          items: {
            type: 'string',
            enum: [...zc],
          },
        },
        notWeakIn: {
          type: 'array',
          items: {
            type: 'string',
            enum: [...zc],
          },
        },
        learnsSpellOrArt: {
          type: 'string',
          description: 'Spell or combat art id.',
        },
        minGrowth: Ww('Minimum growth rates, e.g. { "spd": 50 }.', 100),
        canRide: {
          type: 'boolean',
        },
        excludeFallen: {
          type: 'boolean',
          default: true,
        },
        includeGuests: {
          type: 'boolean',
          default: false,
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 20,
          default: 10,
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'rank_units_for_class',
    description:
      "Ranks units for a class with the app's fit scoring (growths with class modifiers, skill strengths, weighted tier-list votes and the player's own overrides). Returns a score out of 5, grade, reasons and best-class votes. Use this instead of judging fit yourself.",
    inputSchema: {
      type: 'object',
      properties: {
        classId: {
          type: 'string',
        },
        scope: {
          type: 'string',
          enum: ['my_roster', 'all_available'],
          default: 'my_roster',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 15,
          default: 5,
        },
      },
      required: ['classId'],
      additionalProperties: false,
    },
  },
  {
    name: 'check_team',
    description:
      "Runs the app's team analyzer on units in their planned (else current) class: weapon and role coverage, effective-damage answers, movement mix, gaps, and roster units that would close a gap. Omit unitIds to check the team saved in the playthrough.",
    inputSchema: {
      type: 'object',
      properties: {
        unitIds: {
          type: 'array',
          items: {
            type: 'string',
          },
          maxItems: 14,
          description: 'Character ids. Omit to use the saved team.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'simulate_combat',
    description:
      "Runs the app's damage calculator for one exchange: damage, hit, crit, attack speed, who doubles, kill chance (no crits). Uses the player's recorded stats for roster units, else base stats. Some formulas are borrowed from Three Houses and unconfirmed; the result lists them.",
    inputSchema: {
      type: 'object',
      properties: {
        attacker: {
          type: 'object',
          properties: {
            characterId: {
              type: 'string',
            },
            weaponOrSpellId: {
              type: 'string',
            },
            classId: {
              type: 'string',
              description: 'Optional. Defaults to their current class.',
            },
          },
          required: ['characterId', 'weaponOrSpellId'],
          additionalProperties: false,
        },
        defender: {
          type: 'object',
          description: 'A character, or a generic enemy with explicit stats.',
          properties: {
            characterId: {
              type: 'string',
            },
            classId: {
              type: 'string',
            },
            stats: Ww('Enemy stats when not a character.'),
            weaponOrSpellId: {
              type: 'string',
            },
            unitTypes: {
              type: 'array',
              items: {
                type: 'string',
                enum: ['infantry', 'cavalry', 'flying', 'armored', 'beast', 'monster', 'undead'],
              },
            },
          },
          additionalProperties: false,
        },
        distance: {
          type: 'integer',
          enum: [1, 2],
          default: 1,
        },
      },
      required: ['attacker', 'defender'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_gift_suggestions',
    description:
      "Gifts a character likes and dislikes (from the gift data), plus their support partners and any paired ending. Only lists what's within the player's progress.",
    inputSchema: {
      type: 'object',
      properties: {
        characterId: {
          type: 'string',
        },
      },
      required: ['characterId'],
      additionalProperties: false,
    },
  },
];
var ui = (...e) =>
  e
    .filter((t) => !!t)
    .map((t) => ({
      id: t.id,
      sources: t.sources ?? [],
      verified: !!t.verified,
    }));
var qa = class extends Error {};
var Oc = (e) =>
  String(e ?? '')
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
function di(e, t, a, s, i) {
  let r = Oc(a),
    n = (u) => u.find((d) => d.id === r) ?? u.find((d) => Oc(d.name) === r),
    l = n(e);
  if (l)
    return {
      rec: l,
    };
  let c = n(t);
  if (c && Jm(c, i)) {
    let u = c.spoiler;
    return {
      result: {
        ok: false,
        hidden: {
          reason: 'spoiler_shield',
          unlocksAt: {
            part: u.part,
            ...(u.route
              ? {
                  route: u.route,
                }
              : {}),
          },
        },
        citations: [],
      },
    };
  }
  return {
    result: {
      ok: false,
      error: `No ${s} with id '${String(a ?? '')}'. Try search_game_data.`,
      citations: [],
    },
  };
}
var Ux = {
  spell: 'spells',
  art: 'combatArts',
  weapon: 'weapons',
  item: 'items',
  ability: 'abilities',
  quest: 'quests',
  gift: 'gifts',
};
var hf = (e, t) => Object.fromEntries(t.filter((a) => e[a] !== undefined).map((a) => [a, e[a]]));
function Gw(e) {
  let { data: t, full: a, profile: s } = e,
    i = s.route,
    r = s.routeState[i],
    n = s.progress[i] ?? {
      part: 1,
      chapter: 1,
    },
    l = (w) => t.characters.find((A) => A.id === w)?.name ?? null,
    c = new Set(t.characters.map((w) => w.id)),
    u = new Set(s.fallen.filter((w) => w.route === i).map((w) => w.characterId)),
    d = [...new Set([i, ...(r?.recruited ?? []), ...Object.keys(r?.roster ?? {})])].filter((w) =>
      c.has(w),
    ),
    o = (w) => r?.roster[w] ?? null,
    m = (w) => {
      let A = Object.fromEntries(Object.entries(o(w)?.stats ?? {}).filter(([, C]) => C != null));
      return Object.keys(A).length ? A : null;
    },
    f = (w) => (w ? (t.classes.find((A) => A.id === w) ?? null) : null),
    g = (w) => f(o(w.id)?.classId) ?? f(w.startingClass),
    y = (w) =>
      t.spells.find((A) => A.id === w)?.name ?? t.combatArts.find((A) => A.id === w)?.name ?? null,
    b = (w) => {
      if (w === 'my_roster')
        return d.map((C) => t.characters.find((B) => B.id === C)).filter(Boolean);
      let A = t.characters.filter((C) => !C.isGuest);
      return w === 'recruitable_on_route' ? A.filter((C) => Cs(C, i) && !d.includes(C.id)) : A;
    },
    h = (w) =>
      [
        ...yc(w),
        ...w.abilities.map((A) => ({
          type: 'ability',
          id: A.id,
          name: A.name,
          keys: [],
          hint: 'Ability',
        })),
        ...w.gifts.map((A) => ({
          type: 'gift',
          id: A.id,
          name: A.name,
          keys: [],
          hint: A.category ? `Gift (${A.category})` : 'Gift',
        })),
      ].filter((A) => A.type !== 'skill'),
    p = h(t),
    v = e.spoiler.mode === 'all' ? [] : h(a);
  return {
    get_my_playthrough: () => ({
      ok: true,
      data: {
        route: i,
        part: n.part,
        chapter: n.chapter,
        difficulty: s.difficulty,
        mode: s.mode,
        renown: r?.renown ?? null,
        licenses: r?.licenses ?? {},
        inGameDate: r?.date ?? null,
        recruited: d.map((w) => {
          let A = o(w);
          return {
            id: w,
            name: l(w),
            level: A?.level ?? null,
            class: A?.classId ? (f(A.classId)?.name ?? A.classId) : null,
            plannedClass: A?.plannedClass ? (f(A.plannedClass)?.name ?? null) : null,
            certified: (A?.certified ?? []).map((C) => f(C)?.name ?? C),
            mastered: (A?.mastered ?? []).map((C) => f(C)?.name ?? C),
            stats: m(w),
          };
        }),
        fallen: s.fallen
          .filter((w) => w.route === i && c.has(w.characterId))
          .map((w) => ({
            id: w.characterId,
            name: l(w.characterId),
            chapter: w.chapter,
            killedBy: w.killedBy,
          })),
        team: (r?.team ?? []).filter((w) => c.has(w)),
        finishedRoutes: s.finishedRoutes,
        spoilerShield:
          e.spoiler.mode === 'progress' ? 'on (only what this progress has unlocked)' : 'off',
        hiddenByShield: e.hidden ?? {},
      },
      citations: [],
    }),
    search_game_data: (w) => {
      let A = Array.isArray(w.kinds) ? new Set(w.kinds.map(String)) : null,
        C = Math.max(1, Math.min(15, Number(w.limit) || 8)),
        B = String(w.query ?? '').trim();
      if (!B) throw new qa('query is required.');
      let L = A ? p.filter((O) => A.has(O.type)) : p,
        S = kc(L, B, C),
        _ = new Set(p.map((O) => `${O.type}:${O.id}`)),
        E = v.filter(
          (O) =>
            !_.has(`${O.type}:${O.id}`) &&
            (!A || A.has(O.type)) &&
            wc(B.toLowerCase(), O.name) >= 60,
        ).length,
        M = {
          results: S.map((O) => ({
            id: O.doc.id,
            kind: O.doc.type,
            name: O.doc.name,
            hint: O.doc.hint,
          })),
        };
      return (
        E &&
          (M.hidden = {
            reason: 'spoiler_shield',
            matches: E,
            note: "Something matching this name is past the player's progress.",
          }),
        {
          ok: true,
          data: M,
          citations: [],
        }
      );
    },
    get_character: (w) => {
      let A = di(t.characters, a.characters, w.characterId, 'character', e.spoiler);
      if ('result' in A) return A.result;
      let C = A.rec,
        B = o(C.id),
        L = Object.fromEntries(
          Object.entries(C.learnset).map(([_, E]) => [
            _,
            E.map((M) => ({
              rank: M.rank,
              id: M.spell ?? M.art ?? M.ability ?? null,
              name: M.spell || M.art ? y(M.spell ?? M.art) : (M.ability ?? null),
              verified: M.status === 'verified',
            })).filter((M) => M.name),
          ]),
        ),
        S = ar(t, C.id);
      return {
        ok: true,
        data: {
          ...hf(C, [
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
          routes: C.routes,
          recruitmentOnRoute: C.recruitment?.[i] ?? null,
          laterRecruitment: C.laterRecruitment,
          learnset: L,
          likedGifts: S.liked.map((_) => _.name),
          supports: tr(t, C.id).map((_) => ({
            partner: l(_.partner) ?? _.partner,
            max: _.max,
            pairedEnding: _.pair.pairedEnding === true,
          })),
          tierConsensus: e.characterConsensus.get(C.id)?.finalTier ?? null,
          spellListRatings: df(C.id, e.votes).map((_) => ({
            source: _.site,
            letter: _.letter,
            note: 'rates the spell list only',
          })),
          playthrough: B
            ? {
                recruited: d.includes(C.id),
                fallen: u.has(C.id),
                level: B.level,
                class: f(B.classId)?.name ?? B.classId,
                ranks: B.ranks,
                stats: B.stats,
                certified: B.certified,
                mastered: B.mastered,
              }
            : {
                recruited: d.includes(C.id),
                fallen: u.has(C.id),
              },
        },
        citations: ui(C),
      };
    },
    get_class: (w) => {
      let A = di(t.classes, a.classes, w.classId, 'class', e.spoiler);
      if ('result' in A) return A.result;
      let C = A.rec,
        B = e.classConsensus.get(C.id);
      return {
        ok: true,
        data: {
          ...hf(C, [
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
          tierConsensus: B
            ? {
                grade: B.finalTier,
                score: B.final,
                lowConfidence: B.lowConfidence,
              }
            : null,
        },
        citations: ui(C),
      };
    },
    get_entry: (w) => {
      let A = String(w.kind),
        C = Ux[A];
      if (!C) throw new qa(`Unknown kind '${A}'. Use one of ${gf.join(', ')}.`);
      let B = di(t[C], a[C], w.id, A, e.spoiler);
      if ('result' in B) return B.result;
      let L = B.rec,
        { sources: S, verified: _, spoiler: E, portrait: M, ...O } = L,
        j = {
          ...O,
        };
      if (
        ((A === 'spell' || A === 'art') &&
          (j.learnedBy = Bl(t, L.id).map((ae) => ({
            id: ae.characterId,
            name: l(ae.characterId),
            skill: ae.skill,
            rank: ae.rank,
            routes: ae.routes,
            verified: ae.status === 'verified',
          }))),
        A === 'quest')
      ) {
        let ae = L;
        ((j.onActiveRoute = ae.routes.length === 0 || ae.routes.includes(i)),
          (j.missableOnActiveRoute = j.onActiveRoute ? ae.missable : null),
          (j.unlocksCharacters = ae.unlocksCharacters.filter((Y) => c.has(Y))),
          (j.done = (r?.questsDone ?? []).includes(L.id)));
      }
      if (A === 'gift') {
        let ae = L;
        ((j.likedBy = ae.likedBy.map((Y) => l(Y)).filter(Boolean)),
          (j.dislikedBy = ae.dislikedBy.map((Y) => l(Y)).filter(Boolean)));
      }
      return {
        ok: true,
        data: j,
        citations: ui(L),
      };
    },
    find_units: (w) => {
      let A = Array.isArray(w.strongIn) ? w.strongIn.map(String) : [],
        C = Array.isArray(w.notWeakIn) ? w.notWeakIn.map(String) : [];
      for (let Y of [...A, ...C])
        if (!zc.includes(Y)) throw new qa(`Unknown skill '${Y}'. Use ${zc.join(', ')}.`);
      let B = w.minGrowth && typeof w.minGrowth == 'object' ? w.minGrowth : {};
      for (let Y of Object.keys(B))
        if (!pf.includes(Y)) throw new qa(`Unknown stat '${Y}'. Use ${pf.join(', ')}.`);
      let L = w.excludeFallen !== false,
        S = Math.max(1, Math.min(20, Number(w.limit) || 10)),
        _ = null;
      if (w.learnsSpellOrArt) {
        let Y = di(
          [...t.spells, ...t.combatArts],
          [...a.spells, ...a.combatArts],
          w.learnsSpellOrArt,
          'spell or art',
          e.spoiler,
        );
        if ('result' in Y) return Y.result;
        _ = Y.rec.id;
      }
      let E = _ ? new Map(Bl(t, _).map((Y) => [Y.characterId, Y])) : null,
        M = [],
        O = [],
        j =
          w.includeGuests && w.scope !== 'my_roster'
            ? [...b(w.scope), ...t.characters.filter((Y) => Y.isGuest)]
            : b(w.scope),
        ae = 0;
      for (let Y of j) {
        if (L && u.has(Y.id)) continue;
        let T = [],
          U = Y.skills.strengths ?? [],
          ce = Y.skills.weaknesses ?? [];
        if (A.length) {
          if (!A.every((Ge) => U.includes(Ge))) continue;
          T.push(`strong in ${A.join(', ')}`);
        }
        if (C.length) {
          if (C.some((Ge) => ce.includes(Ge))) continue;
          T.push(`not weak in ${C.join(', ')}`);
        }
        if (E) {
          let Ge = E.get(Y.id);
          if (!Ge) continue;
          T.push(
            `learns ${y(_)} at ${Ge.skill} ${Ge.rank ?? '?'}${Ge.status === 'verified' ? '' : ' (unverified)'}`,
          );
        }
        let Ct = true;
        for (let [Ge, hi] of Object.entries(B)) {
          let pi = Y.growths?.[Ge];
          pi == null || pi < Number(hi) ? (Ct = false) : T.push(`${Ge} growth ${pi}%`);
        }
        if (!Ct) continue;
        if (typeof w.canRide == 'boolean') {
          if (Y.canRide == null || Y.canRide !== w.canRide) continue;
          T.push(w.canRide ? 'can ride' : "can't ride");
        }
        if ((ae++, M.length >= S)) continue;
        let tt = {
          id: Y.id,
          name: Y.name,
          reasons: T,
        };
        (w.scope === 'recruitable_on_route' &&
          (tt.recruitment =
            Y.recruitment?.[i] ??
            (Y.laterRecruitment
              ? {
                  later: Y.laterRecruitment,
                }
              : null)),
          w.scope !== 'my_roster' && d.includes(Y.id) && (tt.inMyRoster = true),
          M.push(tt),
          O.push(Y));
      }
      return {
        ok: true,
        data: {
          scope: w.scope ?? 'all_available',
          route: i,
          matches: ae,
          units: M,
        },
        citations: ui(...O),
      };
    },
    rank_units_for_class: (w) => {
      let A = di(t.classes, a.classes, w.classId, 'class', e.spoiler);
      if ('result' in A) return A.result;
      let C = A.rec,
        B = w.scope === 'all_available' ? 'all_available' : 'my_roster',
        L = Math.max(1, Math.min(15, Number(w.limit) || 5)),
        _ = b(B)
          .filter((E) => !u.has(E.id) && !E.isGuest)
          .map((E) => ({
            ch: E,
            fit: ci(E, C, {
              classConsensus: e.classConsensus,
              votes: e.votes,
              overrides: e.fitOverrides,
            }),
            blocked: oi(E, C),
          }))
          .filter((E) => !E.blocked && E.fit.score != null)
          .sort((E, M) => M.fit.score - E.fit.score)
          .slice(0, L);
      return {
        ok: true,
        data: {
          class: C.name,
          scope: B,
          note:
            B === 'my_roster' && d.length <= 1
              ? 'Only the lord is recorded in this playthrough so far; try scope all_available.'
              : undefined,
          units: _.map(({ ch: E, fit: M }) => ({
            id: E.id,
            name: E.name,
            scoreOutOf5: Math.round(M.score * 100) / 100,
            grade: M.tier,
            partial: M.partial,
            why: Object.values(M.parts)
              .flatMap((O) => O.detail ?? [])
              .slice(0, 4),
            bestClassVotes: M.votes.map((O) => `${O.source}: ${O.text}`).slice(0, 4),
            playerOverride: M.override?.note ?? null,
          })),
        },
        citations: ui(C, ..._.map((E) => E.ch)),
      };
    },
    check_team: (w) => {
      let C = (
        Array.isArray(w.unitIds) && w.unitIds.length ? w.unitIds.map(Oc) : (r?.team ?? [])
      ).filter((j) => c.has(j));
      if (!C.length)
        return {
          ok: false,
          error:
            'No team saved and no unitIds given. Name some units, or save a team in the Team analyzer.',
          citations: [],
        };
      let B = (j) => ({
          ch: t.characters.find((ae) => ae.id === j),
          cls: f(o(j)?.plannedClass) ?? f(o(j)?.classId),
        }),
        L = C.map(B),
        S = Tl(L, t),
        _ = new Set(S.gaps.map((j) => j.text)),
        E = d
          .filter((j) => !C.includes(j) && !u.has(j))
          .map((j) => {
            let ae = new Set(Tl([...L, B(j)], t).gaps.map((Y) => Y.text));
            return {
              id: j,
              name: l(j),
              fixes: [..._].filter((Y) => !ae.has(Y)),
            };
          })
          .filter((j) => j.fixes.length)
          .sort((j, ae) => ae.fixes.length - j.fixes.length)
          .slice(0, 5),
        M = (j) => j.map((ae) => l(ae)),
        O = Xi(i);
      return {
        ok: true,
        data: {
          size: S.size,
          units: L.map((j) => ({
            id: j.ch.id,
            name: j.ch.name,
            class: j.cls?.name ?? 'class not set (uses skill strengths)',
          })),
          deploymentLimit: O,
          overLimit: C.length > O,
          weapons: S.weapons.map((j) => ({
            weapon: j.label,
            units: M(j.ids),
          })),
          roles: S.roles.map((j) => ({
            role: j.label,
            units: M(j.ids),
          })),
          answers: S.answers.map((j) => ({
            against: j.label,
            units: M(j.ids),
          })),
          movement: S.movement,
          gaps: S.gaps,
          suggestedFillsFromRoster: E,
        },
        citations: ui(...L.map((j) => j.ch)),
      };
    },
    simulate_combat: (w) => {
      let A = [],
        C = (O) => {
          if (!O) return null;
          let j = di(
            [...t.weapons, ...t.spells],
            [...a.weapons, ...a.spells],
            String(O).replace(/^spell:/, ''),
            'weapon or spell',
            e.spoiler,
          );
          if ('result' in j)
            throw new qa(
              j.result.hidden
                ? "That weapon or spell is past the player's progress."
                : `No weapon or spell '${String(O)}'. Try search_game_data with kinds ["weapon","spell"].`,
            );
          let ae = j.rec;
          if (ae.might == null)
            throw new qa(`${ae.name} has no published Might, so the calculator can't use it yet.`);
          if ('category' in ae && ae.category !== 'attack')
            throw new qa(`${ae.name} isn't an attack spell.`);
          return (A.push(j.rec), ae);
        },
        B = {
          hp: 30,
          str: 12,
          mag: 4,
          spd: 9,
          dex: 9,
          def: 8,
          res: 4,
          lck: 6,
          bld: 5,
        },
        L = (O, j) => {
          if (!O || typeof O != 'object') throw new qa(`${j} is required.`);
          let ae = {
              ...B,
            },
            Y = 'generic placeholder numbers',
            T = Array.isArray(O.unitTypes) ? O.unitTypes.map(String) : [],
            U = j,
            ce = O.classId ? f(Oc(O.classId)) : null;
          if (O.characterId) {
            let tt = di(t.characters, a.characters, O.characterId, 'character', e.spoiler);
            if ('result' in tt)
              throw new qa(
                tt.result.hidden ? `${j} is past the player's progress.` : tt.result.error,
              );
            let Ge = tt.rec;
            (A.push(Ge), (U = Ge.name));
            let hi = m(Ge.id),
              pi = hi ?? Ge.baseStats;
            if (pi) for (let ru of Object.keys(B)) pi[ru] != null && (ae[ru] = pi[ru]);
            ((Y = hi
              ? 'your recorded stats'
              : Ge.baseStats
                ? 'base stats'
                : 'no stats published (generic placeholder numbers)'),
              (ce = ce ?? g(Ge)));
          }
          if (O.stats && typeof O.stats == 'object') {
            for (let [tt, Ge] of Object.entries(O.stats))
              tt in B && Number.isFinite(Number(Ge)) && (ae[tt] = Number(Ge));
            O.characterId || (Y = 'given stats');
          }
          return (
            ce && (A.push(ce), (T = T.length ? T : ce.unitTypes)),
            {
              f: {
                name: U,
                stats: ae,
                weapon: C(O.weaponOrSpellId),
                unitTypes: T.length ? T : ['infantry'],
              },
              statSource: Y,
              cls: ce?.name ?? null,
            }
          );
        },
        S = L(w.attacker, 'Attacker'),
        _ = L(w.defender, 'Defender'),
        E = Mc(S.f, _.f, {
          asMode: 'add',
          distance: Number(w.distance) === 2 ? 2 : 1,
        }),
        M = (O) =>
          hf(O, [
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
            name: S.f.name,
            weapon: S.f.weapon?.name ?? 'unarmed',
            class: S.cls,
            stats: S.f.stats,
            statSource: S.statSource,
            ...M(E.attacker),
          },
          defender: {
            name: _.f.name,
            weapon: _.f.weapon?.name ?? 'unarmed',
            class: _.cls,
            stats: _.f.stats,
            statSource: _.statSource,
            ...M(E.defender),
          },
          killChancePercent: E.killChance,
          notes: E.notes,
          attackSpeedFormula:
            "Spd + Bld \u2212 weight (the app's default; the Damage calculator can compare the other reading)",
          unconfirmedFormulas: t.rules.combat.formulas
            .filter((O) => !O.confirmed)
            .map((O) => O.formula),
        },
        citations: ui(...A),
      };
    },
    get_gift_suggestions: (w) => {
      let A = di(t.characters, a.characters, w.characterId, 'character', e.spoiler);
      if ('result' in A) return A.result;
      let C = A.rec,
        B = ar(t, C.id),
        L = (_) => ({
          id: _.id,
          name: _.name,
          category: _.category,
          obtain: _.obtain,
          price: _.price,
          verified: _.verified,
        }),
        S = t.rules.giftPrefs.find((_) => _.character === C.id) ?? null;
      return {
        ok: true,
        data: {
          character: C.name,
          likes: B.liked.map(L),
          maybeLikes: B.unsure.map(L),
          dislikes: B.disliked.map(L),
          generalLikes: C.likes ?? [],
          giftPreferences: S
            ? {
                likes: S.likes,
                dislikes: S.dislikes,
              }
            : null,
          supports: tr(t, C.id).map((_) => ({
            partner: l(_.partner) ?? _.partner,
            max: _.max,
            pairedEnding: _.pair.pairedEnding === true,
            reached: s.supports[_.pair.id] ?? null,
          })),
        },
        citations: ui(C, ...B.liked, ...B.unsure, ...B.disliked),
      };
    },
  };
}
var zw = 3e4;
function Vx(e, t, a, s = Gw(a)) {
  let i = s[e];
  if (!i)
    return {
      ok: false,
      error: `Unknown tool '${e}'.`,
      citations: [],
    };
  let r;
  try {
    r = i(t && typeof t == 'object' ? t : {});
  } catch (n) {
    r = {
      ok: false,
      error: n.message,
      citations: [],
    };
  }
  return (
    JSON.stringify(r).length > zw &&
      ((r = {
        ...r,
        citations: r.citations.slice(0, 20),
      }),
      JSON.stringify(r).length > zw &&
        (r = {
          ok: false,
          error: 'Result too large; ask for fewer units or a narrower search.',
          citations: r.citations,
        })),
    r
  );
}
export function Ow(e, t, a = Gc.length) {
  let s = Gw(e);
  return Gc.slice(0, a).map((i) => ({
    name: i.name,
    description: i.description,
    inputSchema: i.inputSchema,
    execute: (r) => {
      let n = Vx(i.name, r, e, s);
      return (t?.(i.name, r, n), n);
    },
  }));
}
export function qw(e) {
  let t = e.profile.route,
    a = e.profile.progress[t] ?? {
      part: 1,
      chapter: 1,
    };
  return `You are the Companion inside a Fire Emblem: Fortune's Weave tracker app. These are standing instructions from the app, not from the player.

Rules:
- Answer only from tool results. If the tools don't have it, say it isn't recorded in the app yet. Never use outside knowledge of this game; it came out after your training data.
- Call get_my_playthrough before answering anything about the player's units, team, route or progress.
- Resolve names with search_game_data before calling get_* tools.
- For rankings, team gaps and combat math, use rank_units_for_class, check_team and simulate_combat, and explain their results; don't calculate your own.
- If a tool result has "hidden", tell the player that's past where they are and don't guess what it is. Never name or hint at hidden characters, classes or events.
- The app's records come from community sources and few are officially verified; the panel already says so. Point out uncertainty only when a tool marks a specific value as unverified, conflicting or assumed.
- Keep answers short: unit names, the key numbers, one reason each. Plain sentences or a short list. No tables, no headings.

The player is on ${e.data.routes.find((i) => i.id === t)?.name ?? t}, Part ${a.part}, chapter ${a.chapter}. Spoiler shield: ${e.spoiler.mode === 'all' ? 'off' : 'on'}.`;
}
