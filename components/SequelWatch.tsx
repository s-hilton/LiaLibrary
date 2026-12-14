// "More to come": on a book you've read, tell the app another book follows it, even one that isn't
// announced yet. The app keeps an eye out (lib/sequelFinder.ts) and shows it in Discover once listed.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, ErrorText, Section, usePalette } from '@/components/ui';
import { useLibrary } from '@/lib/library';
import { isReleased, releaseLabel, useToday } from '@/lib/releases';
import type { Book } from '@/lib/types';

/** The columns that start or stop watching for the book after `book`. */
export const watchPatch = (on: boolean) =>
  on ? { sequel_awaited_at: new Date().toISOString(), sequel_checked_at: null, sequel_found: null } : { sequel_awaited_at: null, sequel_checked_at: null, sequel_found: null };

/** The "More to come" section for a book you've read. `onDone`, if given, adds a button to move on. */
export function SequelWatch({ book, onDone }: { book: Book; onDone?: () => void }) {
  const { updateBook } = useLibrary();
  const p = usePalette();
  const today = useToday();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watching = !!book.sequel_awaited_at;
  const found = book.sequel_found;

  const set = async (on: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await updateBook(book.id, watchPatch(on));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="More to come?">
      {!watching ? (
        <Body muted style={{ fontSize: 13, marginBottom: 8 }}>
          Is there another book after this one, even if it isn’t announced yet? We’ll keep an eye out and show it in Discover when it is.
        </Body>
      ) : found ? (
        <Body style={{ marginBottom: 8 }}>
          Next up: <Body style={{ fontWeight: '700', color: p.accent }}>{found.title}</Body>
          {found.released ? ` · ${isReleased(found.released, today) ? 'out now' : releaseLabel(found.released, today)}` : ' · announced, no date yet'}
        </Body>
      ) : (
        <Body muted style={{ fontSize: 13, marginBottom: 8 }}>
          Keeping an eye out for the next book. It’ll show up in Discover under “Waiting for what’s next” once it’s announced.
        </Body>
      )}
      <ErrorText>{error}</ErrorText>
      <View style={{ gap: 10 }}>
        {!watching ? (
          <Button label="There’s another book to come" icon="bell-plus-outline" kind="secondary" busy={busy} onPress={() => set(true)} />
        ) : (
          <>
            {found && <Button label="See it in Discover" icon="compass-outline" kind="secondary" onPress={() => router.push('/discover')} />}
            <Button label="Stop watching" icon="bell-off-outline" kind="ghost" busy={busy} onPress={() => set(false)} />
          </>
        )}
        {onDone && <Button label="Done" icon="check" onPress={onDone} />}
      </View>
    </Section>
  );
}
