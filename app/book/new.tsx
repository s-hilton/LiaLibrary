// Add a book: search Open Library, Google Books and the books other readers added by hand, by title,
// author or ISBN, and pick the right one, which fills in the title, author, cover, pages and genre; or add
// it by hand, with a cover from Google Images or your photos. Either way, set its shelf, rating and tags below.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { BookForm, formFromBook, formToColumns, type BookFormValues } from '@/components/BookForm';
import { Body, Button, ErrorText, Field, Heading, Icon, Page, Section, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { findBooks, type FoundBook } from '@/lib/discover';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { isReleased, releaseLabel, releasePatch } from '@/lib/releases';

const norm = (s: string) => s.trim().toLowerCase();
const SEARCH_DELAY_MS = 450;

export default function NewBookScreen() {
  const { books, addBook, startReading } = useLibrary();
  const p = usePalette();
  const [query, setQuery] = useState('');
  /** The latest search that came back, with the text it was for. */
  const [found, setFound] = useState<{ q: string; results: FoundBook[] | null } | null>(null);
  /** The Open Library book picked, or 'manual' when adding by hand; null while still searching. */
  const [picked, setPicked] = useState<FoundBook | 'manual' | null>(null);
  const [value, setValue] = useState<BookFormValues>(formFromBook());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = query.trim();
  const ready = q.length >= 2;
  const current = ready && found?.q === q ? found : null;
  const searching = ready && !current;
  const results = current?.results ?? null;
  const searchError = current && !current.results ? 'Search isn’t reachable right now. Check your connection, or add the book by hand.' : null;

  // Search as you type, once you pause.
  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      findBooks(q, controller.signal)
        .then((r) => setFound({ q, results: r }))
        .catch((e) => (e as Error).name !== 'AbortError' && setFound({ q, results: null }));
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  const inLibrary = (r: FoundBook) => books.find((b) => b.source_key === r.key || (norm(b.title) === norm(r.title) && norm(b.author) === norm(r.author)));

  const pick = (r: FoundBook) => {
    setPicked(r);
    setValue({ ...formFromBook(), title: r.title, author: r.author, cover_url: r.coverUrl, genre: r.genre, total_pages: r.pages ? String(r.pages) : '', release_date: r.released ?? '' });
    setError(null);
  };
  const byHand = () => {
    setPicked('manual');
    setValue({ ...formFromBook(), title: results?.length ? '' : q });
    setError(null);
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const cols = formToColumns(value);
      const found = picked && picked !== 'manual' ? picked : null;
      // A date you typed (or changed) is yours; one the catalogue gave may be refined by the lookup later.
      const typed = !!cols.release_date && cols.release_date !== (found?.released ?? null);
      const book = await addBook(
        {
          ...cols,
          ...releasePatch(cols.release_date, typed),
          release_checked_at: cols.release_date ? new Date().toISOString() : null,
          status: cols.status === 'reading' ? 'tbr' : cols.status,
          source_key: found?.key ?? null,
          // A series you typed is kept; otherwise it's looked up in the background.
          series_checked_at: cols.series ? new Date().toISOString() : null,
        },
        value.tagIds
      );
      if (cols.status === 'reading') await startReading(book.id, cols.started_on);
      // No cover yet: the cover finder looks for one in the background (see lib/covers.ts).
      router.replace({ pathname: '/book/[id]', params: { id: book.id } });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  if (picked) {
    const found = picked === 'manual' ? null : picked;
    return (
      <Page>
        <Heading sub={found ? 'Check the details, pick a shelf, and add it.' : 'Fill in what you know. Only the title is needed.'}>
          {found ? 'Add this book' : 'Add by hand'}
        </Heading>
        {found && (
          <View style={[styles.chosen, { backgroundColor: shade(p.paper, -0.05), borderColor: shade(p.paper, -0.15) }]}>
            <Cover url={value.cover_url} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: p.paperInk }]} numberOfLines={3}>{found.title}</Text>
              <Text style={{ color: p.paperInk, opacity: 0.7 }} numberOfLines={2}>
                {found.author || 'Unknown author'}{found.year ? ` · ${found.year}` : ''}
              </Text>
              {!!found.released && !isReleased(found.released) && (
                <Text style={{ color: p.accent, fontWeight: '700', fontSize: 13 }}>Not out yet · {releaseLabel(found.released)}</Text>
              )}
            </View>
          </View>
        )}
        <Button label={found ? 'Not this one? Search again' : 'Back to search'} icon="magnify" kind="ghost" onPress={() => setPicked(null)} style={{ alignSelf: 'flex-start', marginBottom: 8 }} />
        {/* A book from the catalogues keeps its own cover; one without (or added by hand) can be given one. */}
        <BookForm value={value} onChange={setValue} showCover={!found?.coverUrl} shared={!found || found.key.startsWith('lore:')} />
        <ErrorText>{error}</ErrorText>
        <Button label="Add to library" icon="book-plus" onPress={save} busy={busy} style={{ marginTop: 16 }} />
      </Page>
    );
  }

  return (
    <Page>
      <Heading sub="Search Open Library, Google Books and the books other Lore readers have added, then tap your book. Its cover, pages and genre come with it.">Find your book</Heading>
      <Field
        label="Title, author or ISBN"
        value={query}
        onChangeText={setQuery}
        placeholder="e.g. Fourth Wing, or Rebecca Yarros"
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />

      {searching && <ActivityIndicator style={{ marginVertical: 12 }} color={p.accent} />}
      <ErrorText>{searchError}</ErrorText>

      {results && !searching && (
        <View>
          {results.length === 0 && <Body muted>No books found for “{q}”. Check the spelling, try the author’s name, or add it by hand (you can find its cover on Google Images).</Body>}
          {results.map((r) => {
            const mine = inLibrary(r);
            return (
              <Pressable
                key={r.key}
                onPress={() => (mine ? router.push({ pathname: '/book/[id]', params: { id: mine.id } }) : pick(r))}
                accessibilityRole="button"
                accessibilityLabel={`${r.title} by ${r.author || 'unknown author'}${mine ? ', already in your library' : ''}`}
                style={({ pressed }) => [styles.result, { borderBottomColor: shade(p.paper, -0.12), opacity: pressed ? 0.6 : 1 }]}>
                <Cover url={r.coverUrl} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: p.paperInk }]} numberOfLines={2}>{r.title}</Text>
                  <Text style={{ color: p.paperInk, opacity: 0.7 }} numberOfLines={1}>
                    {r.author || 'Unknown author'}{r.year ? ` · ${r.year}` : ''}
                  </Text>
                  {!!r.released && !isReleased(r.released) && (
                    <Text style={{ color: p.accent, fontWeight: '700', fontSize: 12 }}>Not out yet · {releaseLabel(r.released)}</Text>
                  )}
                  {!!r.pages && <Text style={{ color: p.paperInk, opacity: 0.5, fontSize: 12 }}>{r.pages} pages</Text>}
                </View>
                {mine ? (
                  <Text style={{ color: p.accent, fontWeight: '700' }}>In library</Text>
                ) : (
                  <Icon name="plus-circle-outline" size={26} color={p.accent} />
                )}
              </Pressable>
            );
          })}
        </View>
      )}

      <Section title="Can’t find it?">
        <Button label="Add it by hand" icon="pencil-outline" kind="secondary" onPress={byHand} />
        <Button label="Import books" icon="import" kind="ghost" onPress={() => router.push('/import')} style={{ marginTop: 6 }} />
      </Section>
    </Page>
  );
}

function Cover({ url }: { url: string | null }) {
  const p = usePalette();
  return url ? (
    <Image source={{ uri: url }} style={styles.cover} accessibilityIgnoresInvertColors />
  ) : (
    <View style={[styles.cover, { backgroundColor: shade(p.paper, -0.15), alignItems: 'center', justifyContent: 'center' }]}>
      <Icon name="book-outline" size={20} color={shade(p.paper, -0.4)} />
    </View>
  );
}

const styles = StyleSheet.create({
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  chosen: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 6 },
  cover: { width: 48, height: 72, borderRadius: 3 },
  title: { fontFamily: serif, fontSize: 16, fontWeight: '600' },
});
