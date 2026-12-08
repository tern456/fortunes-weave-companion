/** One assistant reply in the chat: text, status/notes and links to the records it cited. */
import type { GameData } from '../../data/types';
import { classNames } from '../../lib/format';
import { recordPath, Link } from '../../lib/router';
import { FormattedText } from './FormattedText';
import type { ChatMessage } from './types';

/** Record kinds that have a page in the app, with the collection that holds them. */
const LINKABLE_KINDS = [
  ['character', 'characters'],
  ['class', 'classes'],
  ['weapon', 'weapons'],
  ['spell', 'spells'],
  ['art', 'combatArts'],
  ['item', 'items'],
  ['quest', 'quests'],
] as const;

/** Renders an assistant message with up to eight citation links. */
export function AssistantMessage({ message, data }: { message: ChatMessage; data: GameData }) {
  const links = (message.citations ?? [])
    .map((citation) => {
      for (const [kind, collection] of LINKABLE_KINDS) {
        const records: readonly { id: string; name: string }[] = data[collection];
        const record = records.find((candidate) => candidate.id === citation.id);
        if (record)
          return {
            id: citation.id,
            name: record.name,
            to: recordPath(kind, citation.id),
          };
      }
      return null;
    })
    .filter((link) => !!link)
    .slice(0, 8);
  return (
    <div className="max-w-[92%] self-start text-[15px] leading-relaxed">
      {message.text && <FormattedText text={message.text} />}
      {message.status && <p className="text-sm text-ink-faint italic">{message.status}</p>}
      {message.note && (
        <p
          className={classNames(
            'mt-1 text-sm',
            message.error && message.note !== 'Stopped.' ? 'text-madder' : 'text-ink-faint',
          )}
        >
          {message.note}
        </p>
      )}
      {!message.status && !message.error && links.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {links.map((link) => (
            <Link
              to={link.to}
              title="Open in the app"
              className="rounded-full border border-thread px-2 py-0.5 text-xs text-ink-soft hover:border-woad hover:text-woad"
              key={link.id}
            >
              {link.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
