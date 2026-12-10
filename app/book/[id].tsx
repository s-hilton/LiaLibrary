import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { BookForm, formFromBook, formToColumns, type BookFormValues } from '@/components/BookForm';
import { BookCover } from '@/components/library/BookOnPodium';
import { Body, Button, ErrorText, Flames, Heading, Stars, Page, Section, usePalette } from '@/components/ui';
import { confirm } from '@/lib/confirm';
import { today, useLibrary } from '@/lib/library';
import { customShelves, progressPercent, shelfLabel } from '@/lib/queries';
import { READARK_URL } from '@/lib/spice';

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lib = useLibrary();
  const palette = usePalette();
  const book = lib.books.find((b) => b.id === id);
  const [value, setValue] = useState<BookFormValues>(formFromBook(book));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!book) {
    return (
      <Page>
        <Heading>Book not found</Heading>
        <Body muted>It may have been deleted.</Body>
      </Page>
    );
  }

  const run = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run('save', async () => {
      const cols = formToColumns(value);
      const { status, ...rest } = cols;
      // A spice level you change is yours now, not Readark's or an estimate.
      await lib.updateBook(book.id, rest.spice === book.spice ? rest : { ...rest, spice_source: null });
      await lib.setBookTags(book.id, value.tagIds);
      if (status !== book.status) {
        if (status === 'reading') await lib.startReading(book.id);
        else await lib.setStatus(book.id, status, cols.finished_on);
      }
      setEditing(false);
    });

  const reading = book.status === 'reading';
  const onPodium = lib.currentBook?.id === book.id;
  const pct = progressPercent(book);
  const tagNames = book.tagIds.map((t) => lib.tags.find((x) => x.id === t)?.name).filter(Boolean);
  const statusName = shelfLabel(book.status, lib.library);

  return (
    <Page>
      <Stack.Screen options={{ title: book.title }} />
      {editing ? (
        <>
          <Heading>Edit book</Heading>
          <BookForm value={value} onChange={setValue} />
          <ErrorText>{error}</ErrorText>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Button label="Save" icon="content-save" onPress={save} busy={busy === 'save'} style={{ flex: 1 }} />
            <Button label="Cancel" kind="secondary" onPress={() => setEditing(false)} style={{ flex: 1 }} />
          </View>
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <BookCover book={book} width={110} palette={palette} />
            <View style={{ flex: 1, gap: 6 }}>
              <Heading sub={(book.author || 'Unknown author') + (book.edition ? ` · ${book.edition}` : '')}>{book.title}</Heading>
              <Body>
                {onPodium ? 'Open on the podium' : reading ? 'Currently reading (floating above the podium)' : `Shelved in ${statusName}`}
                {book.status === 'read' && book.finished_on ? ` · finished ${book.finished_on}` : ''}
              </Body>
              {book.rating != null && <Stars value={book.rating} />}
              <Flames value={book.spice} />
              {book.spice != null && book.spice_source === 'readark' && (
                <Body muted style={{ fontSize: 13 }}>
                  Spice from{' '}
                  <Text style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL(READARK_URL)} accessibilityRole="link">
                    Readark
                  </Text>
                </Body>
              )}
              {book.spice != null && book.spice_source === 'ai' && <Body muted style={{ fontSize: 13 }}>Estimated spice (from reviews online)</Body>}
              {book.spice == null && !book.spice_checked_at && <Body muted style={{ fontSize: 13 }}>Looking up spice…</Body>}
              {!!book.genre && <Body muted>{book.genre}</Body>}
              <Body muted>{book.owned ? 'You own a physical copy' : 'Not owned'}{book.total_pages ? ` · ${book.total_pages} pages` : ''}</Body>
              {book.signed && <Body muted>Signed{book.signed_where ? ` · ${book.signed_where}` : ''}</Body>}
              {book.multiple_copies && <Body muted>{book.copy_count ? `You have ${book.copy_count} copies` : 'You have more than one copy'}</Body>}
              {book.multiple_copies &&
                book.copy_links.map((url) => (
                  <Body muted key={url} style={{ fontSize: 13 }}>
                    <Text style={{ textDecorationLine: 'underline' }} numberOfLines={1} onPress={() => /^https?:\/\//i.test(url) && Linking.openURL(url)} accessibilityRole="link">
                      {url.replace(/^https?:\/\/(www\.)?/i, '')}
                    </Text>
                  </Body>
                ))}
              {reading && pct != null && <Body muted>Progress: {book.progress_page != null ? `page ${book.progress_page}` : `${Math.round(pct)}%`}</Body>}
            </View>
          </View>
          {tagNames.length > 0 && <Body muted style={{ marginTop: 12 }}>Tags: {tagNames.join(', ')}</Body>}
          <ErrorText>{error}</ErrorText>

          <Section title="Actions">
            <View style={{ gap: 10 }}>
              {reading ? (
                <>
                  <Button label="Log progress" icon="bookmark-outline" onPress={() => router.push({ pathname: '/progress', params: { id: book.id } })} />
                  {!onPodium && (
                    <Button label="Put it on the podium" icon="book-open-page-variant" kind="secondary" busy={busy === 'settle'} onPress={() => run('settle', async () => { await lib.settleBook(book.id); router.navigate('/'); })} />
                  )}
                </>
              ) : (
                <Button label="Start reading" icon="book-open-page-variant" busy={busy === 'start'} onPress={() => run('start', async () => { await lib.startReading(book.id); router.navigate('/'); })} />
              )}
              {book.status !== 'read' && (
                <Button label="Mark finished" icon="check-decagram" kind="secondary" busy={busy === 'read'} onPress={() => run('read', () => lib.setStatus(book.id, 'read', today()))} />
              )}
              {book.status !== 'dnf' && (
                <Button label="Did not finish" icon="close-octagon-outline" kind="secondary" busy={busy === 'dnf'} onPress={() => run('dnf', () => lib.setStatus(book.id, 'dnf'))} />
              )}
              {book.status !== 'tbr' && (
                <Button label="Move to TBR" icon="bookmark-plus-outline" kind="secondary" busy={busy === 'tbr'} onPress={() => run('tbr', () => lib.setStatus(book.id, 'tbr'))} />
              )}
              {customShelves(lib.library)
                .filter((c) => c.shelf !== book.status)
                .map((c) => (
                  <Button key={c.shelf} label={`Move to ${c.name}`} icon="bookshelf" kind="secondary" busy={busy === c.shelf} onPress={() => run(c.shelf, () => lib.setStatus(book.id, c.shelf))} />
                ))}
              <Button label="Edit details" icon="pencil" kind="secondary" onPress={() => { setValue(formFromBook(book)); setEditing(true); }} />
              <Button
                label="Delete book"
                icon="trash-can-outline"
                kind="ghost"
                onPress={async () => {
                  if (await confirm('Delete this book?', `“${book.title}” will be removed from your library.`, 'Delete')) {
                    await run('delete', () => lib.deleteBook(book.id));
                    router.back();
                  }
                }}
              />
            </View>
          </Section>
        </>
      )}
    </Page>
  );
}
