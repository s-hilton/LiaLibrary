import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover } from '@/components/library/BookOnPodium';
import { Bookcase } from '@/components/library/Bookcase';
import { DoorPreview } from '@/components/library/Door';
import { Body, Button, Flames, Heading, Icon, Page, Stars } from '@/components/ui';
import { PALETTES, resolveDesign, shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { BOOK_COLUMNS, toBook, useLibrary, type BookRow } from '@/lib/library';
import { customShelves, shelfBooks, shelfLabel } from '@/lib/queries';
import { formatReleaseDate } from '@/lib/releases';
import { supabase } from '@/lib/supabase';
import type { Book, Library, ShelfKey } from '@/lib/types';

const MAX_WIDTH = 1100;
const ROW_HEIGHT = 120;

/**
 * A friend's library, to look round but not change: their bookcases in their own design, and what
 * they're reading now. Tapping a book shows its details. The database only lets friends read each
 * other's books, so nothing here could change them even if it tried.
 */
export default function FriendLibraryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<{ id: string; library: Library | null; books: Book[]; error?: string } | null>(null);
  const [shelf, setShelf] = useState<ShelfKey>('read');
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState<Book | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      supabase.from('libraries').select('*').eq('user_id', id).maybeSingle(),
      supabase.from('books').select(BOOK_COLUMNS).eq('user_id', id).order('created_at'),
    ])
      .then(([lib, bk]) => {
        if (cancelled) return;
        const error = lib.error?.message ?? bk.error?.message;
        setState({ id, library: (lib.data as Library | null) ?? null, books: ((bk.data as BookRow[] | null) ?? []).map(toBook), error });
      })
      .catch((e) => !cancelled && setState({ id, library: null, books: [], error: (e as Error).message }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const loaded = state && state.id === id ? state : null;
  const library = loaded?.library ?? null;
  const books = useMemo(() => loaded?.books ?? [], [loaded]);
  const design = useMemo(() => resolveDesign(library?.design), [library?.design]);
  const p = PALETTES[design.palette];
  const reading = books.filter((b) => b.status === 'reading');
  const cases: { shelf: ShelfKey; label: string }[] = [
    { shelf: 'read', label: shelfLabel('read', library) },
    { shelf: 'tbr', label: shelfLabel('tbr', library) },
    { shelf: 'dnf', label: shelfLabel('dnf', library) },
    ...customShelves(library).map((c) => ({ shelf: c.shelf as ShelfKey, label: c.name })),
  ];
  const onShelf = shelfBooks(books, shelf);

  if (!loaded) {
    return (
      <View style={[styles.centre, { backgroundColor: p.wall }]}>
        <Stack.Screen options={{ title: 'Visiting', ...visitingHeader }} />
        <ActivityIndicator color={p.ink} />
      </View>
    );
  }

  if (!library) {
    return (
      <Page>
        <Stack.Screen options={{ title: 'Visiting', ...visitingHeader }} />
        <Heading sub={loaded.error ?? 'You can only visit the libraries of friends who have said yes to your request.'}>Can’t visit this library</Heading>
      </Page>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: p.wall }}>
      <Stack.Screen options={{ title: library.name, ...visitingHeader, headerStyle: { backgroundColor: p.wall }, headerTintColor: p.ink }} />
      {/* the floor, below the wall */}
      <View pointerEvents="none" style={[styles.floor, { backgroundColor: p.floor }]} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={[styles.plaque, { borderColor: '#d8aa36', backgroundColor: shade(p.wallTrim, -0.25) + 'e6' }]}>
          <Text style={[styles.name, { color: p.ink }]} numberOfLines={1}>{library.name}</Text>
          <Text style={[styles.username, { color: p.ink }]}>@{library.username}</Text>
        </View>
        <View style={[styles.visiting, { backgroundColor: 'rgba(20,14,10,0.45)' }]}>
          <Icon name="eye-outline" size={14} color="#f6efe2" />
          <Text style={styles.visitingText}>Visiting: you can look round, but not change anything</Text>
        </View>

        {reading.length > 0 && (
          <View style={styles.reading}>
            <Text style={[styles.readingTitle, { color: p.ink }]}>Reading now</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 4 }}>
              {reading.map((b) => (
                <Pressable key={b.id} onPress={() => setOpen(b)} accessibilityRole="button" accessibilityLabel={`${b.title}, reading now`}>
                  <BookCover book={b} width={64} palette={p} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {cases.map((c) => {
            const on = c.shelf === shelf;
            const count = books.filter((b) => b.status === c.shelf).length;
            return (
              <Pressable
                key={c.shelf}
                onPress={() => setShelf(c.shelf)}
                style={[styles.tab, { borderColor: on ? p.accent : p.ink + '66', backgroundColor: on ? p.accent : shade(p.wallTrim, -0.25) + 'cc' }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}>
                <Text style={{ color: on ? '#fff' : p.ink, fontWeight: '600' }}>{c.label}</Text>
                <Text style={{ color: on ? '#fff' : p.ink, opacity: 0.75, fontSize: 12 }}>{count}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.caseWrap} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
          {width > 0 && <Bookcase key={shelf} shelf={shelf} books={onShelf} design={design} rowHeight={ROW_HEIGHT} onBookPress={setOpen} />}
        </View>
        {onShelf.length === 0 && <Text style={[styles.empty, { color: p.ink }]}>No books on this bookcase yet.</Text>}
      </ScrollView>

      <BookPeek book={open} library={library} onClose={() => setOpen(null)} />
    </View>
  );
}

/** Home to your own library: a tiny copy of your own front door. */
function HomeDoor() {
  const { design } = useLibrary();
  const home = () => {
    if (router.canDismiss()) router.dismissAll();
    router.navigate('/');
  };
  return (
    <Pressable onPress={home} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go home to your own library" style={styles.homeDoor}>
      <DoorPreview design={{ ...design, door: { ...design.door, plaque: 'none' } }} width={13} />
    </Pressable>
  );
}

/** The header while visiting: no back arrow, just the little door home. */
const visitingHeader = { headerBackVisible: false, headerLeft: () => <HomeDoor /> };

/** A book's details, read only. */
function BookPeek({ book, library, onClose }: { book: Book | null; library: Library; onClose: () => void }) {
  const p = PALETTES[resolveDesign(library.design).palette];
  return (
    <Modal visible={!!book} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close">
        {book && (
          <Pressable style={[styles.sheet, { backgroundColor: p.paper }]} onPress={() => {}}>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <BookCover book={book} width={96} palette={p} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.bookTitle, { color: p.paperInk }]}>{book.title}</Text>
                {!!book.author && <Text style={{ color: p.paperInk, fontStyle: 'italic', fontFamily: serif }}>{book.author}</Text>}
                {!!book.edition && <Body muted>{book.edition}</Body>}
                <Body muted>On {shelfLabel(book.status, library)}</Body>
                {book.rating != null && <Stars value={book.rating} size={16} />}
                {book.spice != null && <Flames value={book.spice} size={16} />}
                {!!book.genre && <Body muted>{book.genre}</Body>}
                {book.status === 'read' && !!book.finished_on && <Body muted>Finished {formatReleaseDate(book.finished_on)}</Body>}
                {book.total_pages != null && <Body muted>{book.total_pages} pages</Body>}
              </View>
            </View>
            <Button label="Close" kind="secondary" onPress={onClose} style={{ marginTop: 14 }} />
          </Pressable>
        )}
      </Pressable>
    </Modal>
  );
}

const textShadow = { textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } };

const styles = StyleSheet.create({
  homeDoor: { paddingHorizontal: 10, paddingVertical: 2 },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '22%' },
  content: { padding: 10, alignItems: 'center', gap: 10 },
  plaque: { alignSelf: 'center', borderWidth: 2, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 6, alignItems: 'center', maxWidth: '86%', marginTop: 6 },
  name: { fontFamily: serif, fontSize: 22, fontWeight: '700' },
  username: { fontSize: 11, opacity: 0.75 },
  visiting: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 },
  visitingText: { color: '#f6efe2', fontSize: 12, ...textShadow },
  reading: { width: '100%', maxWidth: MAX_WIDTH, gap: 6 },
  readingTitle: { fontFamily: serif, fontSize: 16, fontWeight: '700', ...textShadow },
  tabs: { gap: 8, paddingHorizontal: 4 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  caseWrap: { width: '100%', maxWidth: MAX_WIDTH },
  empty: { textAlign: 'center', opacity: 0.8 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 420, borderRadius: 12, padding: 18 },
  bookTitle: { fontFamily: serif, fontSize: 19, fontWeight: '700' },
});
