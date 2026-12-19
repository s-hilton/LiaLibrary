import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { Body, Section, usePalette } from '@/components/ui';
import { useSynopsis } from '@/lib/synopsis';
import type { Book } from '@/lib/types';

/** Longer than this, the synopsis starts folded, with "Read more". */
const FOLD = 420;

/** A book's synopsis, looked up the first time it's opened from a bookshelf. */
export function Synopsis({ book }: { book: Book }) {
  const p = usePalette();
  const synopsis = useSynopsis(book);
  const [open, setOpen] = useState(false);
  const long = typeof synopsis === 'string' && synopsis.length > FOLD;

  return (
    <Section title="Synopsis">
      {synopsis === 'loading' ? (
        <Body muted style={{ fontSize: 13 }}>Looking up the synopsis…</Body>
      ) : !synopsis ? (
        <Body muted style={{ fontSize: 13 }}>Synopsis not available.</Body>
      ) : (
        <>
          <Body style={{ lineHeight: 22 }}>{long && !open ? `${synopsis.slice(0, FOLD).replace(/\s+\S*$/, '')}…` : synopsis}</Body>
          {long && (
            <Pressable onPress={() => setOpen((o) => !o)} hitSlop={8} accessibilityRole="button" style={{ marginTop: 6 }}>
              <Text style={{ color: p.accent, fontWeight: '700' }}>{open ? 'Show less' : 'Read more'}</Text>
            </Pressable>
          )}
        </>
      )}
    </Section>
  );
}
