'use client';

import { useState } from 'react';
import { plainDescription } from '@/lib/plain-description';

/** Roughly what fits in the clamped lines on a phone; shorter text needs no toggle. */
const LONG_TEXT = 200;

export function SeriesDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const plain = plainDescription(text);
  if (!plain) return null;
  const isLong = plain.length > LONG_TEXT || plain.split('\n').length > 3;

  return (
    <div className="mt-5 max-w-prose">
      <p
        className={`whitespace-pre-line text-[15px] leading-relaxed text-foreground/85 ${
          isLong && !expanded ? 'line-clamp-3' : ''
        }`}
      >
        {isLong && !expanded ? plain.replace(/\s*\n\s*/g, ' ') : plain}
      </p>
      {isLong && (
        <button
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="-ml-2 min-h-10 px-2 text-sm font-medium text-muted hover:text-foreground"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
