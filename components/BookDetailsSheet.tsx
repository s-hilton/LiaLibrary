// A book from Discover's results, opened: its cover, synopsis, tags and spice, with a button to add it.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, Button, Chip, ChipRow, Flames, Icon, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { bookDetails, tagsOf, type BookDetails, type DiscoverResult } from '@/lib/discover';
import type { ResultSpice } from '@/lib/discoverSpice';
import { serif } from '@/lib/fonts';
import { isReleased, releaseLabel } from '@/lib/releases';
import { READARK_URL, readarkDetails, type ReadarkDetails } from '@/lib/spice';

type Props = {
  result: DiscoverResult | null;
  spice: ResultSpice | undefined;
  /** Tags already worked out for the list, so the sheet shows the same ones while it loads more. */
  tags: string[];
  selectedTags: string[];
  /** Whether a tag is one the results can be filtered by (others are only shown). */
  canFilter: (tag: string) => boolean;
  onTagPress: (tag: string) => void;
  inLibrary: boolean;
  adding: boolean;
  onAdd: () => void;
  onOpenInLibrary: () => void;
  onClose: () => void;
};

/** Synopses already loaded this visit. */
const loaded = new Map<string, BookDetails>();

export function BookDetailsSheet({ result, spice, tags, selectedTags, canFilter, onTagPress, inLibrary, adding, onAdd, onOpenInLibrary, onClose }: Props) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [fetched, setFetched] = useState<{ key: string; details: BookDetails } | null>(null);
  const [readarkFetched, setReadarkFetched] = useState<{ id: number; details: ReadarkDetails | null } | null>(null);
  const readarkId = spice?.state === 'done' ? spice.readark?.id : undefined;

  const details: BookDetails | 'loading' | null = !result
    ? null
    : (loaded.get(result.key) ?? (fetched?.key === result.key ? fetched.details : 'loading'));
  const readark = readarkId && readarkFetched?.id === readarkId ? readarkFetched.details : null;

  useEffect(() => {
    if (!result || loaded.has(result.key)) return;
    const abort = new AbortController();
    bookDetails(result, abort.signal)
      .then((d) => {
        loaded.set(result.key, d);
        setFetched({ key: result.key, details: d });
      })
      .catch(() => {
        if (!abort.signal.aborted) setFetched({ key: result.key, details: { description: null, subjects: result.subjects } });
      });
    return () => abort.abort();
  }, [result]);

  useEffect(() => {
    if (!readarkId) return;
    let live = true;
    readarkDetails(readarkId).then((d) => live && setReadarkFetched({ id: readarkId, details: d }));
    return () => {
      live = false;
    };
  }, [readarkId]);

  if (!result) return null;

  const loading = details === 'loading';
  const synopsis = details && details !== 'loading' ? details.description : null;
  const allTags = [
    ...new Set([
      ...tags,
      ...(details && details !== 'loading' ? tagsOf(details.subjects) : []),
      ...(readark?.tropes ?? []).map((t) => t.name),
    ]),
  ];
  const line = shade(p.paper, -0.12);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { backgroundColor: p.paper, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.handle, { backgroundColor: shade(p.paper, -0.25) }]} />
          <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
            <Icon name="close" size={24} color={p.paperInk} />
          </Pressable>
          <ScrollView contentContainerStyle={{ paddingBottom: 8 }}>
            <View style={styles.top}>
              {result.coverUrl ? (
                <Image source={{ uri: result.coverUrl }} style={styles.cover} />
              ) : (
                <View style={[styles.cover, { backgroundColor: shade(p.paper, -0.15), alignItems: 'center', justifyContent: 'center' }]}>
                  <Icon name="book-open-page-variant" size={32} color={shade(p.paper, -0.4)} />
                </View>
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.title, { color: p.paperInk }]}>{result.title}</Text>
                <Text style={{ color: p.paperInk, opacity: 0.75, fontSize: 15 }}>{result.author || 'Unknown author'}</Text>
                <Text style={{ color: p.paperInk, opacity: 0.6, fontSize: 13 }}>
                  {[result.released ? null : result.year, result.pages ? `${result.pages} pages` : null, readark?.series].filter(Boolean).join(' · ')}
                </Text>
                {!!result.released && (
                  <Text style={{ color: isReleased(result.released) ? p.paperInk : p.accent, opacity: isReleased(result.released) ? 0.6 : 1, fontSize: 13, fontWeight: isReleased(result.released) ? '400' : '700' }}>
                    {isReleased(result.released) ? releaseLabel(result.released) : `Not out yet · ${releaseLabel(result.released)}`}
                  </Text>
                )}
                <SpiceLine spice={spice} />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              {inLibrary ? (
                <Button label="Open in your library" icon="bookshelf" kind="secondary" onPress={onOpenInLibrary} style={{ flex: 1 }} />
              ) : (
                <Button label="Add to TBR" icon="plus" busy={adding} onPress={onAdd} style={{ flex: 1 }} />
              )}
            </View>

            <Text style={[styles.heading, { color: p.paperInk, borderTopColor: line }]}>Synopsis</Text>
            {loading ? (
              <ActivityIndicator color={p.accent} style={{ marginVertical: 12, alignSelf: 'flex-start' }} />
            ) : synopsis ? (
              <Body style={{ lineHeight: 22 }}>{synopsis}</Body>
            ) : (
              <Body muted>No synopsis found for this book in Open Library or Google Books.</Body>
            )}
            {readark?.editor_note ? (
              <Body muted style={{ marginTop: 10, fontStyle: 'italic' }}>
                “{readark.editor_note}” — Readark
              </Body>
            ) : null}

            {allTags.length > 0 && (
              <>
                <Text style={[styles.heading, { color: p.paperInk, borderTopColor: line }]}>Tags</Text>
                <Body muted style={{ fontSize: 13, marginBottom: 6 }}>Tap one to filter your results by it.</Body>
                <ChipRow>
                  {allTags.map((t) => (
                    <Chip key={t} label={t} selected={selectedTags.includes(t)} onPress={canFilter(t) ? () => onTagPress(t) : undefined} />
                  ))}
                </ChipRow>
              </>
            )}

            {readark?.content_warnings?.length ? (
              <>
                <Text style={[styles.heading, { color: p.paperInk, borderTopColor: line }]}>Content warnings</Text>
                <Body muted style={{ fontSize: 14 }}>{readark.content_warnings.join(' · ')}</Body>
              </>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** The book's spice, and where it came from. */
export function SpiceLine({ spice, compact }: { spice: ResultSpice | undefined; compact?: boolean }) {
  const p = usePalette();
  const muted = { color: p.paperInk, opacity: 0.6, fontSize: compact ? 11 : 13 };
  if (!spice || spice.state === 'checking') {
    return (
      <View style={styles.spiceRow}>
        <ActivityIndicator size="small" color="#e2561f" />
        <Text style={muted}>{compact ? 'Spice…' : 'Finding spice…'}</Text>
      </View>
    );
  }
  if (spice.state === 'failed') return <Text style={muted}>{compact ? 'Spice ?' : 'Couldn’t look up spice right now.'}</Text>;
  if (spice.spice == null) {
    if (compact) return <Text style={muted}>{spice.estimated || spice.source === 'yours' ? 'Spice not rated' : 'Spice: tap to estimate'}</Text>;
    return <Text style={muted}>{spice.note ?? 'Not rated for spice yet.'}</Text>;
  }
  return (
    <View style={compact ? styles.spiceRow : { gap: 2, marginTop: 4 }}>
      <View style={styles.spiceRow}>
        <Flames value={spice.spice} size={compact ? 13 : 18} />
        {spice.spice === 0 && <Text style={muted}>No spice</Text>}
      </View>
      {!compact && (
        <Text style={muted}>
          {spice.source === 'yours' && 'Your spice rating'}
          {spice.source === 'ai' && `Estimated from reviews online${spice.note ? `: ${spice.note}` : ''}`}
          {spice.source === 'readark' && (
            <>
              Spice from{' '}
              <Text style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL(READARK_URL)} accessibilityRole="link">
                Readark
              </Text>
            </>
          )}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '88%', width: '100%', maxWidth: 720, alignSelf: 'center', borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 18, paddingTop: 10 },
  handle: { width: 44, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 8 },
  close: { position: 'absolute', right: 14, top: 12, zIndex: 2 },
  top: { flexDirection: 'row', gap: 14, paddingRight: 28 },
  cover: { width: 96, height: 144, borderRadius: 4 },
  title: { fontFamily: serif, fontSize: 21, fontWeight: '700' },
  heading: { fontFamily: serif, fontSize: 17, fontWeight: '700', marginTop: 16, paddingTop: 12, marginBottom: 6, borderTopWidth: 1 },
  spiceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
