/**
 * Draw rule metadata: the built-in rule presets ("themes"), rule labels and hints, and the
 * choices offered by the rule editor on the Draw page.
 */
import type { DrawPreset } from '../../lib/userState';

/** Presets shipped with the app, listed before the user's own. */
export const BUILT_IN_PRESETS: DrawPreset[] = [
  { id: 'anything', name: 'Anything goes', rules: [], builtIn: true },
  { id: 'male', name: 'Male only', rules: [{ kind: 'gender', value: 'male' }], builtIn: true },
  {
    id: 'female',
    name: 'Female only',
    rules: [{ kind: 'gender', value: 'female' }],
    builtIn: true,
  },
  { id: 'infantry', name: 'Infantry only', rules: [{ kind: 'infantryOnly' }], builtIn: true },
  { id: 'mounted', name: 'Mounted only', rules: [{ kind: 'mountedOnly' }], builtIn: true },
  { id: 'fliers', name: 'Fliers only', rules: [{ kind: 'fliersOnly' }], builtIn: true },
  { id: 'armored', name: 'Armored only', rules: [{ kind: 'armoredOnly' }], builtIn: true },
  {
    id: 'axes',
    name: 'One weapon: Axes',
    rules: [{ kind: 'weapon', value: 'axes' }],
    builtIn: true,
  },
  { id: 'nomagic', name: 'No magic', rules: [{ kind: 'noMagic' }], builtIn: true },
  { id: 'magic', name: 'Magic only', rules: [{ kind: 'magicOnly' }], builtIn: true },
  { id: 'nohealers', name: 'No healers', rules: [{ kind: 'noHealers' }], builtIn: true },
  {
    id: 'nospecialty',
    name: 'Tier cap: no Advanced',
    rules: [{ kind: 'tierCap', value: 'specialty' }],
    builtIn: true,
  },
  { id: 'underdogs', name: 'Underdogs', rules: [{ kind: 'underdogs' }], builtIn: true },
  { id: 'benched', name: 'Flame Lord benched', rules: [{ kind: 'lordBenched' }], builtIn: true },
  { id: 'randomlord', name: 'Random lord', rules: [{ kind: 'randomLord' }], builtIn: true },
  { id: 'ironman', name: 'Ironman', rules: [{ kind: 'ironman' }], builtIn: true },
];

/** Rule kind -> label shown in the rule editor. */
export const RULE_LABELS: Record<string, string> = {
  gender: 'Gender',
  infantryOnly: 'Infantry only',
  mountedOnly: 'Mounted only',
  fliersOnly: 'Fliers only',
  armoredOnly: 'Armored only',
  weapon: 'One weapon type',
  noMagic: 'No magic',
  magicOnly: 'Magic only',
  noHealers: 'No healers',
  tierCap: 'Tier cap',
  underdogs: 'Underdogs',
  lordBenched: 'Flame Lord benched',
  randomLord: 'Random lord',
  ironman: 'Ironman',
};

/** Rules without a value, shown as checkboxes. */
export const TOGGLE_RULE_KINDS = [
  'infantryOnly',
  'mountedOnly',
  'fliersOnly',
  'armoredOnly',
  'noMagic',
  'magicOnly',
  'noHealers',
  'underdogs',
  'lordBenched',
  'randomLord',
  'ironman',
];

/** Weapon skills the "One weapon type" rule can pick. */
export const WEAPON_RULE_CHOICES = [
  'swords',
  'spears',
  'axes',
  'bows',
  'gauntlets',
  'blackMagic',
  'whiteMagic',
];

/** Extra explanation for rules whose label isn't self-explanatory. */
export const RULE_HINTS: Record<string, string> = {
  underdogs: 'Only units in the bottom third of the character consensus',
  lordBenched: 'The Flame Lord sits out where the story allows',
  randomLord: 'Part II route picked from your finished routes',
  ironman: 'Classic mode, every death logged',
};
