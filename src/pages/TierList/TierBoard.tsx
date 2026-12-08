/** The tier rows (S to D plus Unranked) with draggable chips for each character or class. */
import { useState, type CSSProperties, type DragEvent } from 'react';

import { Portrait } from '../../components/ui';
import { classNames } from '../../lib/format';
import { TIER_STYLES } from '../../lib/labels';
import { TIER_LETTERS, type ConsensusTier } from '../../lib/tiers';
import type { ConsensusMap } from '../../state/AppProvider';

import { ClassGroupDot } from '../classes/shared';

/** A character or class shown on the board. */
export interface TierChip {
  id: string;
  name: string;
  /** Which board it goes on: a class tier ("advanced", ...) or "all" for characters. */
  group: string;
  /** Class colour group (classes only). */
  colorGroup?: string | null;
  portrait?: string;
  /** Faded because it isn't available on the selected route. */
  dim: boolean;
  dimReason?: string;
}

/** Characters or classes. */
export type TierKind = 'character' | 'class';

interface TierBoardProps {
  chips: TierChip[];
  consensus: ConsensusMap;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Called when a chip is dropped on a row; `tier` is null for the Unranked row. */
  onDropTier: (id: string, tier: ConsensusTier | null) => void;
  kind: TierKind;
}

/** One board of tier rows; chips are sorted by score within each row and can be dragged between rows. */
export function TierBoard({
  chips,
  consensus,
  selectedId,
  onSelect,
  onDropTier,
  kind,
}: TierBoardProps) {
  const [dragOverRow, setDragOverRow] = useState<string | null>(null);
  const rows = [...TIER_LETTERS, null];

  const handleDrop = (tier: ConsensusTier | null) => (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain');
    if (id) onDropTier(id, tier);
    setDragOverRow(null);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-thread bg-cloth">
      {rows.map((tier) => {
        const rowChips = chips
          .filter((chip) => (consensus.get(chip.id)?.finalTier ?? null) === tier)
          .sort(
            (a, b) =>
              (consensus.get(b.id)?.final ?? 0) - (consensus.get(a.id)?.final ?? 0) ||
              a.name.localeCompare(b.name),
          );
        const rowKey = tier ?? 'none';
        return (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragOverRow(rowKey);
            }}
            onDragLeave={() => setDragOverRow(null)}
            onDrop={handleDrop(tier)}
            className={classNames(
              'grid grid-cols-[4.5rem_minmax(0,1fr)] border-b border-thread/70 last:border-0',
              dragOverRow === rowKey && 'bg-woad-soft/50',
            )}
            key={rowKey}
          >
            <div
              className={classNames(
                'grid place-items-center border-r border-thread/70 font-display',
                tier ? classNames('text-4xl', TIER_STYLES[tier].fg) : 'text-sm text-ink-faint',
              )}
            >
              {tier ?? 'Unranked'}
            </div>
            <div
              className="warp flex min-h-14 flex-wrap items-center gap-2 px-3 py-2.5"
              style={{ '--warp': tier ? TIER_STYLES[tier].warp : 'var(--thread)' } as CSSProperties}
            >
              {rowChips.length === 0 && (
                <span className="relative text-sm text-ink-faint">
                  {tier ? '' : 'Nothing unranked'}
                </span>
              )}
              {rowChips.map((chip) => {
                const result = consensus.get(chip.id);
                return (
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData('text/plain', chip.id)}
                    onClick={() => onSelect(chip.id)}
                    aria-pressed={selectedId === chip.id}
                    title={
                      chip.dim
                        ? chip.dimReason
                        : result?.final != null
                          ? `${result.final.toFixed(2)}${result.override ? ' (your score)' : ''}`
                          : 'Unranked'
                    }
                    className={classNames(
                      'relative inline-flex items-center gap-2 rounded-full border bg-cloth py-1 pr-3 pl-1 text-sm shadow-sm',
                      kind === 'class' && 'pl-3',
                      selectedId === chip.id
                        ? 'border-ink ring-2 ring-ink/20'
                        : result?.lowConfidence
                          ? 'border-dashed border-ink-faint'
                          : 'border-thread',
                      chip.dim && 'opacity-35',
                    )}
                    key={chip.id}
                  >
                    {kind === 'character' ? (
                      <Portrait name={chip.name} url={chip.portrait} size={24} />
                    ) : (
                      <ClassGroupDot group={chip.colorGroup ?? null} />
                    )}
                    <span className="text-ink">{chip.name}</span>
                    {result?.final != null && (
                      <span className="tabular text-xs text-ink-faint">
                        {result.final.toFixed(1)}
                      </span>
                    )}
                    {result?.override && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-weld"
                        aria-label="Your override"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
