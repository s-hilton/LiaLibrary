// A book found in Discover, up close: its cover, synopsis and what readers make of it, with a button
// to put it on your TBR. Opened by tapping a Discover result.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, StyleSheet, Text, View } from 'react-native';

import { Body, Button, ErrorText, Flames, Heading, Page, Section, Stars, usePalette } from '@/components/ui';
import { getBookDetails, type BookDetails } from '@/lib/bookDetails';
import { shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { READARK_URL, readarkSpice } from '@/lib/spice';

const norm = (s: string) => s.trim().toLowerCase();
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
/** 12345 → "12,345"; 1234567 → "1.2M". */
const count = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M` : n.toLocaleString('en-US'));

export default function DiscoverBookScreen() {
  const params = useLocalSearchParams<{ key: string; title: string; author: string; year: string; pages: string; coverUrl: string }>();
  const key = one(params.key);
  const title = one(params.title);
  const author = one(params.author);
  const year = parseInt(one(params.year), 10) || null;
  const listedPages = parseInt(one(params.pages), 10) || null;
  const coverUrl = one(params.coverUrl) || null;

  const { books, addBook } = useLibrary();
  const p = usePalette();
  const [details, setDetails] = useState<BookDetails | null>(null);
  const [spice, setSpice] = useState<number | null | undefined>(undefined); // undefined: still looking
  const [showAll, setShowAll] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    getBookDetails(key, title, author, abort.signal).then((d) => !abort.signal.aborted && setDetails(d));
    readarkSpice(title, author.split(',')[0]).then((s) => !abort.signal.aborted && setSpice(typeof s === 'object' ? s.spice : null));
    return () => abort.abort();
  }, [key, title, author]);

  const inLibrary = books.some((b) => b.source_key === key || (norm(b.title) === norm(title) && norm(b.author) === norm(author)));
  const pages = listedPages ?? details?.pages ?? null;

  const add = async () => {
    setAdding(true);
    setError(null);
    try {
      await addBook({ title, author, status: 'tbr', cover_url: coverUrl, total_pages: pages, source_key: key, ...(spice != null ? { spice, spice_source: 'readark' as const } : {}) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdding(false);
    }
  };

  const stat = (label: string, value: string) => (
    <View key={label} style={[styles.stat, { backgroundColor: shade(p.paper, -0.05) }]}>
      <Text style={[styles.statValue, { color: p.paperInk }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: p.paperInk }]}>{label}</Text>
    </View>
  );
  const stats = details
    ? [
        details.haveRead ? stat('have read it', count(details.haveRead)) : null,
        details.reading ? stat('reading now', count(details.reading)) : null,
        details.wantToRead ? stat('want to read', count(details.wantToRead)) : null,
        pages ? stat('pages', count(pages)) : null,
      ].filter(Boolean)
    : [];
  const published = details?.published ?? (year ? String(year) : null);
  const synopsis = details?.synopsis;
  const long = !!synopsis && synopsis.length > 600;

  return (
    <Page>
      <Stack.Screen options={{ title }} />
      <View style={{ flexDirection: 'row', gap: 16 }}>
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={styles.cover} accessibilityLabel={`Cover of ${title}`} />
        ) : (
          <View style={[styles.cover, { backgroundColor: shade(p.paper, -0.15) }]} />
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <Heading sub={(author || 'Unknown author') + (published ? ` · ${published}` : '')}>{title}</Heading>
          {details?.rating != null && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Stars value={Math.round(details.rating * 2) / 2} />
              <Body muted style={{ fontSize: 13 }}>
                {details.rating.toFixed(1)}
                {details.ratingCount ? ` from ${count(details.ratingCount)} rating${details.ratingCount === 1 ? '' : 's'}` : ''}
              </Body>
            </View>
          )}
          {spice != null && (
            <View style={{ gap: 2 }}>
              <Flames value={spice} />
              <Body muted style={{ fontSize: 13 }}>
                Spice from{' '}
                <Text style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL(READARK_URL)} accessibilityRole="link">
                  Readark
                </Text>
              </Body>
            </View>
          )}
          {!!details?.publisher && <Body muted style={{ fontSize: 13 }}>{details.publisher}</Body>}
        </View>
      </View>

      <View style={{ marginTop: 14 }}>
        {inLibrary ? (
          <Body style={{ color: p.accent, fontWeight: '700' }}>Already in your library</Body>
        ) : (
          <Button label="Add to TBR" icon="plus" onPress={add} busy={adding} />
        )}
        <ErrorText>{error}</ErrorText>
      </View>

      {!details ? (
        <ActivityIndicator style={{ marginTop: 24 }} color={p.accent} />
      ) : (
        <>
          {stats.length > 0 && <View style={styles.stats}>{stats}</View>}

          <Section title="Synopsis">
            {synopsis ? (
              <>
                <Body style={{ lineHeight: 22 }}>{long && !showAll ? `${synopsis.slice(0, 600).replace(/\s+\S*$/, '')}…` : synopsis}</Body>
                {long && <Button label={showAll ? 'Show less' : 'Read more'} kind="ghost" onPress={() => setShowAll(!showAll)} />}
              </>
            ) : (
              <Body muted>No synopsis in the catalogues for this one yet.</Body>
            )}
          </Section>

          {details.subjects.length > 0 && (
            <Section title="Filed under">
              <Body muted>{details.subjects.join(' · ')}</Body>
            </Section>
          )}

          {details.sources.length > 0 && (
            <Body muted style={{ fontSize: 12, marginTop: 16 }}>
              Details from {details.sources.join(' and ')}.
            </Body>
          )}
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  cover: { width: 110, height: 165, borderRadius: 4 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  stat: { borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, minWidth: 90, alignItems: 'center' },
  statValue: { fontFamily: serif, fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 12, opacity: 0.7 },
});
