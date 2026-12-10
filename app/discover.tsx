import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Chip, ChipRow, ErrorText, Field, Flames, Heading, Page, Section, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { GENRES, searchBooks, TROPES, type DiscoverResult } from '@/lib/discover';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const norm = (s: string) => s.trim().toLowerCase();

export default function DiscoverScreen() {
  const { books, tags, addBook } = useLibrary();
  const p = usePalette();
  const [genres, setGenres] = useState<string[]>([]);
  const [tropes, setTropes] = useState<string[]>([]);
  const [myTags, setMyTags] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [spice, setSpice] = useState<number | null>(null);
  const [results, setResults] = useState<DiscoverResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const subjects = [...genres, ...tropes, ...myTags];
  const owned = (r: DiscoverResult) =>
    books.some((b) => b.source_key === r.key || (norm(b.title) === norm(r.title) && norm(b.author) === norm(r.author)));

  const search = async () => {
    abort.current?.abort();
    abort.current = new AbortController();
    setLoading(true);
    setError(null);
    try {
      setResults(await searchBooks(subjects, text, abort.current.signal));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError('Search isn’t reachable right now. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const add = async (r: DiscoverResult) => {
    setAdding(r.key);
    try {
      await addBook({ title: r.title, author: r.author, status: 'tbr', cover_url: r.coverUrl, total_pages: r.pages, source_key: r.key, spice });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdding(null);
    }
  };

  return (
    <Page>
      <Heading sub="Combine genres, tropes and your own tags. Every pick must match.">Discover</Heading>
      <Field label="Keywords (title, author, anything)" value={text} onChangeText={setText} placeholder="e.g. vampire court" onSubmitEditing={search} returnKeyType="search" />

      <Section title="Genres">
        <ChipRow>{GENRES.map((g) => <Chip key={g} label={g} selected={genres.includes(g)} onPress={() => setGenres((l) => toggle(l, g))} />)}</ChipRow>
      </Section>
      <Section title="Tropes">
        <ChipRow>{TROPES.map((t) => <Chip key={t} label={t} selected={tropes.includes(t)} onPress={() => setTropes((l) => toggle(l, t))} />)}</ChipRow>
      </Section>
      {tags.length > 0 && (
        <Section title="Your tags">
          <ChipRow>{tags.map((t) => <Chip key={t.id} label={t.name} selected={myTags.includes(t.name)} onPress={() => setMyTags((l) => toggle(l, t.name))} />)}</ChipRow>
        </Section>
      )}
      <Section title="Spice preference">
        <Flames value={spice} onChange={setSpice} size={26} />
        <Body muted style={{ marginTop: 6, fontSize: 13 }}>
          Public catalogs don’t rate spice, so this can’t narrow results. If you pick a level it’s saved on books you add; otherwise each book’s spice is filled in for you from Readark or estimated from reviews.
        </Body>
      </Section>

      <Button label="Search" icon="magnify" onPress={search} busy={loading} disabled={!subjects.length && !text.trim()} style={{ marginTop: 16 }} />
      <ErrorText>{error}</ErrorText>

      {loading && <ActivityIndicator style={{ marginTop: 16 }} color={p.accent} />}
      {results && !loading && (
        <Section title={results.length ? `${results.length} results` : 'No results'}>
          {results.length === 0 && <Body muted>Try fewer picks. Trope names vary between catalogs.</Body>}
          {results.map((r) => (
            <View key={r.key} style={[styles.result, { borderBottomColor: shade(p.paper, -0.12) }]}>
              {/* Tap the book for its synopsis and stats. */}
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/discover-book',
                    params: { key: r.key, title: r.title, author: r.author, year: r.year ? String(r.year) : '', pages: r.pages ? String(r.pages) : '', coverUrl: r.coverUrl ?? '' },
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`${r.title}${r.author ? ` by ${r.author}` : ''}. Show synopsis and stats`}
                style={({ pressed }) => [styles.open, pressed && { opacity: 0.6 }]}>
              {r.coverUrl ? (
                <Image source={{ uri: r.coverUrl }} style={styles.cover} />
              ) : (
                <View style={[styles.cover, { backgroundColor: shade(p.paper, -0.15) }]} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: p.paperInk }]} numberOfLines={2}>{r.title}</Text>
                <Text style={{ color: p.paperInk, opacity: 0.7 }} numberOfLines={1}>
                  {r.author || 'Unknown author'}{r.year ? ` · ${r.year}` : ''}
                </Text>
                <Text style={{ color: p.accent, fontSize: 12, marginTop: 2 }}>Synopsis & stats ›</Text>
              </View>
              </Pressable>
              {owned(r) ? (
                <Text style={{ color: p.accent, fontWeight: '700' }}>In library</Text>
              ) : (
                <Button label="TBR" icon="plus" kind="secondary" busy={adding === r.key} onPress={() => add(r)} />
              )}
            </View>
          ))}
        </Section>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  cover: { width: 44, height: 66, borderRadius: 3 },
  title: { fontFamily: serif, fontSize: 16, fontWeight: '600' },
});
