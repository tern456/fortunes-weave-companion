/** Counts how many characters' learnsets teach each spell and combat art. */
import { useMemo } from 'react';

import { useApp } from '../../state/AppProvider';

/** Spell or art id -> number of learnset entries (across all characters) that teach it. */
export function useLearnerCounts(): Map<string, number> {
  const { data } = useApp();
  return useMemo(() => {
    const counts = new Map<string, number>();
    for (const character of data.characters) {
      for (const entries of Object.values(character.learnset)) {
        for (const entry of entries) {
          for (const id of [entry.spell, entry.art]) {
            if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
          }
        }
      }
    }
    return counts;
  }, [data.characters]);
}
