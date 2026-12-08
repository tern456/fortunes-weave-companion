/** Types shared by the unit page's sections. */
import type { RosterUnit } from '../../lib/userState';

/** Applies an update to the unit's saved roster entry. */
export type UpdateUnit = (updater: (unit: RosterUnit) => RosterUnit) => void;
