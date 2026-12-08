/**
 * Renders the small Markdown subset the assistant writes: paragraphs, bullet and numbered
 * lists, **bold** and `code`. Headings are shown as plain paragraphs.
 */
import type { ReactNode } from 'react';

import { classNames } from '../../lib/format';

type ListKind = 'ul' | 'ol';

/** A run of consecutive lines: one list, or a single non-list line. */
interface Block {
  list: ListKind | null;
  lines: string[];
}

const renderInline = (line: string): ReactNode[] =>
  line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={index}>{part.slice(2, -2)}</strong>
    ) : part.startsWith('`') && part.endsWith('`') ? (
      <code className="rounded bg-cloth-2 px-1 font-mono text-[13px]" key={index}>
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );

/** The assistant's reply text with light formatting. */
export function FormattedText({ text }: { text: string }) {
  const blocks: Block[] = [];
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trimEnd();
    const list: ListKind | null = /^\s*[-*•]\s+/.test(line)
      ? 'ul'
      : /^\s*\d+[.)]\s+/.test(line)
        ? 'ol'
        : null;
    if (!line.trim()) {
      blocks.push({ list: null, lines: [] });
      continue;
    }
    const previous = blocks[blocks.length - 1];
    if (list && previous?.list === list) previous.lines.push(line);
    else blocks.push({ list, lines: [line] });
  }
  return (
    <div className="space-y-2">
      {blocks
        .filter((block) => block.lines.length)
        .map((block, blockIndex) =>
          block.list ? (
            <ul
              className={classNames(
                'space-y-0.5 pl-5',
                block.list === 'ul' ? 'list-disc' : 'list-decimal',
              )}
              key={blockIndex}
            >
              {block.lines.map((line, lineIndex) => (
                <li key={lineIndex}>{renderInline(line.replace(/^\s*([-*•]|\d+[.)])\s+/, ''))}</li>
              ))}
            </ul>
          ) : (
            block.lines.map((line, lineIndex) => (
              <p key={`${blockIndex}-${lineIndex}`}>{renderInline(line.replace(/^#+\s*/, ''))}</p>
            ))
          ),
        )}
    </div>
  );
}
