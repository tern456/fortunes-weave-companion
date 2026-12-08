/** "Paste a tier list" importer: turns a pasted list into a custom tier source. */
import { useMemo, useState } from 'react';

import { Button, TextInput } from '../../components/ui';
import { useApp } from '../../state/AppProvider';
import type { TierKind } from './TierBoard';
import { createPastedSource, parseTierList } from './tierImport';

/**
 * Collapsed, a prompt with a "Paste a tier list" button (and the last import's confirmation);
 * expanded, a form with a live preview of which names were recognised.
 */
export function PasteTierList({ kind }: { kind: TierKind }) {
  const { full, update } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [site, setSite] = useState('');
  const [url, setUrl] = useState('');
  const [weight, setWeight] = useState('0.5');
  const [text, setText] = useState('');
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const records =
    kind === 'class'
      ? full.classes.map((gameClass) => ({ id: gameClass.id, name: gameClass.name }))
      : full.characters.map((character) => ({ id: character.id, name: character.name }));
  const parsed = useMemo(
    () => (text.trim() ? parseTierList(text, records) : null),
    [text, records],
  );

  if (!isOpen)
    return (
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-dashed border-thread px-4 py-3 text-sm">
        <span className="text-ink-soft">
          Found a list on Reddit, a forum or a stream? Paste it in and it joins the average.
        </span>
        <Button
          onClick={() => {
            setIsOpen(true);
            setConfirmation(null);
          }}
        >
          Paste a tier list
        </Button>
        {confirmation && <span className="text-moss">{confirmation}</span>}
      </div>
    );

  const addList = () => {
    if (!parsed?.entries.length) return;
    const source = createPastedSource({
      site: site.trim() || 'My list',
      url: url.trim(),
      kind,
      weight: Number(weight),
      parsed,
    });
    update((current) => ({
      ...current,
      customSources: [...current.customSources, source],
    }));
    setConfirmation(
      `Added ${source.site}: ${parsed.entries.length} ${kind === 'class' ? 'classes' : 'units'}.`,
    );
    setIsOpen(false);
    setText('');
    setSite('');
    setUrl('');
  };

  return (
    <div className="mb-6 rounded-lg border border-thread bg-cloth p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
        <label className="text-sm text-ink-soft">
          Where it's from
          <TextInput
            value={site}
            onChange={(event) => setSite(event.target.value)}
            placeholder="e.g. r/fireemblem, u/someone"
            className="mt-1 block w-full"
          />
        </label>
        <label className="text-sm text-ink-soft">
          Link (optional)
          <TextInput
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://…"
            className="mt-1 block w-full"
          />
        </label>
        <label className="text-sm text-ink-soft">
          Weight
          <select
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            className="mt-1 block rounded-md border border-thread bg-cloth px-2 py-1.5 text-ink"
          >
            <option value="1">1.0, well reasoned</option>
            <option value="0.5">0.5, community or thin</option>
            <option value="0.25">0.25, just a vibe</option>
          </select>
        </label>
      </div>
      <label className="mt-3 block text-sm text-ink-soft">
        The list, one tier per line
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={7}
          placeholder={
            kind === 'class'
              ? `S: Dancer, Guardian, Charioteer
A: Warrior, Shido
B: Sniper`
              : `S: Sirocco, Guzran
A+: Fabio, Mu
A: Peter, Olympia`
          }
          className="mt-1 w-full rounded-md border border-thread bg-cloth px-3 py-2 font-mono text-sm text-ink"
        />
      </label>
      {parsed && (
        <p className="mt-2 text-sm">
          <span className="text-moss">
            {'Matched '}
            {parsed.entries.length}
            {': '}
            {parsed.entries
              .slice(0, 12)
              .map((entry) => `${entry.name} (${entry.letter})`)
              .join(', ')}
            {parsed.entries.length > 12 ? '…' : ''}
          </span>
          {parsed.unmatched.length > 0 && (
            <span className="block text-weld">
              {"Didn't recognise: "}
              {parsed.unmatched.map((name) => name.name).join(', ')}. Check the spelling.
            </span>
          )}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Button tone="primary" disabled={!parsed?.entries.length} onClick={addList}>
          Add list
        </Button>
        <Button onClick={() => setIsOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}
