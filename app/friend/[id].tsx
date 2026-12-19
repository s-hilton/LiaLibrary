import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover } from '@/components/library/BookOnPodium';
import { BookcaseScreen } from '@/components/library/BookcaseScreen';
import { DoorIntro } from '@/components/library/Door';
import { PodiumRoom } from '@/components/library/PodiumRoom';
import { Synopsis } from '@/components/Synopsis';
import { goHome, VisitBar, type Where } from '@/components/library/VisitBar';
import { Body, Button, Flames, Heading, Page, Stars } from '@/components/ui';
import { PALETTES, resolveDesign } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { BOOK_COLUMNS, toBook, type BookRow } from '@/lib/library';
import { useMotion } from '@/lib/motion';
import { customShelves, shelfLabel } from '@/lib/queries';
import { formatReleaseDate } from '@/lib/releases';
import { supabase } from '@/lib/supabase';
import type { Book, Library, ShelfKey } from '@/lib/types';
import type { Visit } from '@/lib/visit';

/**
 * Visiting a friend's library: their front door swings open and you walk into their podium room,
 * just as they do. Across the top: a tiny copy of your own door to go home, their podium to come back
 * to this room, and a button for each of their bookcases. You can look round but not change anything
 * (the database only lets friends read each other's books); tapping a book shows its details.
 */
export default function FriendLibraryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { enter } = useMotion();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<{ id: string; library: Library | null; books: Book[]; error?: string } | null>(null);
  const [where, setWhere] = useState<Where>('podium');
  const [inside, setInside] = useState(false); // walked in through their door
  const [open, setOpen] = useState<{ book: Book; fromShelf: boolean } | null>(null);
  const walkedIn = useCallback(() => setInside(true), []);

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
  const cases: { shelf: ShelfKey; label: string }[] = library
    ? [
        { shelf: 'read', label: shelfLabel('read', library) },
        { shelf: 'tbr', label: shelfLabel('tbr', library) },
        { shelf: 'dnf', label: shelfLabel('dnf', library) },
        ...customShelves(library).map((c) => ({ shelf: c.shelf as ShelfKey, label: c.name })),
      ]
    : [];

  const visit: Visit | null = library
    ? {
        id: library.user_id,
        library,
        books,
        design,
        onBookPress: (book, fromShelf) => setOpen({ book, fromShelf: !!fromShelf }),
        topBar: <VisitBar design={design} where={where} cases={cases} onGo={setWhere} />,
      }
    : null;

  if (!loaded) {
    return (
      <View style={[styles.centre, { backgroundColor: p.wall }]}>
        <ActivityIndicator color={p.ink} />
      </View>
    );
  }

  if (!library || !visit) {
    return (
      <Page>
        <Heading sub={loaded.error ?? 'You can only visit the libraries of friends who have said yes to your request.'}>Can’t visit this library</Heading>
        <Button label="Go home" icon="door" onPress={goHome} />
      </Page>
    );
  }

  return (
    // No bottom bar while visiting: keep the room clear of the home indicator, with their floor below.
    <View style={{ flex: 1, backgroundColor: p.floor, paddingBottom: insets.bottom }}>
      <Stack.Screen options={{ title: library.name }} />
      {where === 'podium' ? <PodiumRoom visit={visit} /> : <BookcaseScreen key={where} shelf={where} visit={visit} />}
      {!inside && <DoorIntro design={design} name={library.name} onDone={walkedIn} onThrough={enter} />}
      <BookPeek book={open?.book ?? null} synopsis={!!open?.fromShelf} library={library} onClose={() => setOpen(null)} />
    </View>
  );
}

/** A book's details, read only; with its synopsis when its cover was tapped on a bookshelf. */
function BookPeek({ book, synopsis, library, onClose }: { book: Book | null; synopsis: boolean; library: Library; onClose: () => void }) {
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
            {synopsis && (
              <ScrollView style={{ maxHeight: 260 }}>
                <Synopsis book={book} />
              </ScrollView>
            )}
            <Button label="Close" kind="secondary" onPress={onClose} style={{ marginTop: 14 }} />
          </Pressable>
        )}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 420, borderRadius: 12, padding: 18 },
  bookTitle: { fontFamily: serif, fontSize: 19, fontWeight: '700' },
});
