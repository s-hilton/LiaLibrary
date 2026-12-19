import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { TagPicker } from '@/components/BookForm';
import { SequelWatch } from '@/components/SequelWatch';
import { Body, Button, ErrorText, Flames, Heading, Page, Section, Stars } from '@/components/ui';
import { useLibrary } from '@/lib/library';

/**
 * Straight after you finish a book: rate it, give it a spice level if it hasn't one yet, tag it
 * if you like, and say whether there's another book to come. All of it optional.
 */
export default function FinishedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { books, updateBook, setBookTags } = useLibrary();
  const book = books.find((b) => b.id === id);
  const [rating, setRating] = useState(book?.rating ?? null);
  // Spice is only asked for when the book has none when you finish it.
  const [askSpice] = useState(book?.spice == null);
  const [spice, setSpice] = useState<number | null>(null);
  const [tagIds, setTagIds] = useState(book?.tagIds ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!book) return <Page><Heading>Book not found</Heading></Page>;

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const patch = {
        ...(rating !== book.rating ? { rating } : {}),
        // Only a spice level you picked: one may have been found while you were here.
        ...(askSpice && spice != null ? { spice, spice_source: null } : {}),
      };
      if (Object.keys(patch).length) await updateBook(book.id, patch);
      const sameTags = tagIds.length === book.tagIds.length && tagIds.every((t) => book.tagIds.includes(t));
      if (!sameTags) await setBookTags(book.id, tagIds);
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Page>
      <Heading sub={book.author}>Finished {book.title}!</Heading>

      <Section title="Your rating">
        <Stars value={rating} onChange={setRating} size={34} />
        <Body muted style={{ fontSize: 12, marginTop: 4 }}>Tap the left half of a star for a half star.</Body>
      </Section>

      {askSpice && (
        <Section title="Spice">
          <Flames value={spice} onChange={setSpice} size={30} />
        </Section>
      )}

      <TagPicker value={tagIds} onChange={setTagIds} hint="Add any tags you like (optional)." />

      <SequelWatch book={book} />

      <ErrorText>{error}</ErrorText>
      <View style={{ gap: 10 }}>
        <Button label="Save" icon="check" onPress={save} busy={busy} />
        <Button label="Skip" kind="ghost" onPress={() => router.back()} disabled={busy} />
      </View>
    </Page>
  );
}
