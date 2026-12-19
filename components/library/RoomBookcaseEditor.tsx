// Filling a bookcase that stands in the podium room: pick one of its four shelves, then put covers
// from your read books or knick-knacks on it, as many as there's room for. The bookcase is drawn
// above, in your bookcase style, so you can see the space fill up.
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui';
import { KNICKKNACK_GROUPS, KNICKKNACKS, PALETTES, ROOM_BOOKCASE_SHELVES, shade, type Design, type KnickknackGroup, type KnickknackKind, type RoomShelfThing } from '@/lib/design';
import { serif } from '@/lib/fonts';
import type { Book } from '@/lib/types';

import { ROOM_BOOKCASE_SIZE, RoomBookcaseArt, roomBookcaseLayout } from './Bookcase';
import { Cover } from './Cover';
import { KnickknackArt } from './Knickknack';

type Props = {
  visible: boolean;
  design: Design;
  books: Book[];
  shelves: RoomShelfThing[][];
  onChange: (shelves: RoomShelfThing[][]) => void;
  onClose: () => void;
};

const PREVIEW = 1.15; // the bookcase drawn a little larger than in the room
const PICK_ROW = 64;

export function RoomBookcaseEditor({ visible, design, books, shelves, onChange, onClose }: Props) {
  const p = PALETTES[design.palette];
  const insets = useSafeAreaInsets();
  const [shelf, setShelf] = useState(0);
  const [tab, setTab] = useState<'books' | KnickknackGroup>('books');
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const all = useMemo(() => Array.from({ length: ROOM_BOOKCASE_SHELVES }, (_, r) => shelves[r] ?? []), [shelves]);
  const layout = roomBookcaseLayout(design, books, all);
  const row = layout.rows[shelf];
  const byId = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  const onBookcase = new Set(all.flat().flatMap((t) => ('book' in t ? [t.book] : [])));
  // Your read books, most recently finished first, matching what's typed.
  const read = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books
      .filter((b) => b.status === 'read' && (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)))
      .sort((a, b) => (b.finished_on ?? '').localeCompare(a.finished_on ?? '') || a.title.localeCompare(b.title));
  }, [books, query]);

  const nameOf = (t: RoomShelfThing) => ('book' in t ? (byId.get(t.book)?.title ?? 'A deleted book') : KNICKKNACKS[t.knick].name);
  const put = (thing: RoomShelfThing) => {
    if ('book' in thing && onBookcase.has(thing.book)) return setMessage('That book is already on this bookcase.');
    if (!layout.fits(shelf, thing)) return setMessage(`No room left on shelf ${shelf + 1} for ${'book' in thing ? 'that book' : 'that'}. Take something off, or try another shelf.`);
    setMessage(null);
    onChange(all.map((list, r) => (r === shelf ? [...list, thing] : list)));
  };
  const take = (index: number) => {
    setMessage(null);
    onChange(all.map((list, r) => (r === shelf ? list.filter((_, i) => i !== index) : list)));
  };
  const used = row ? Math.round(((row.width - row.free) / row.width) * 100) : 0;
  const line = shade(p.paper, -0.12);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { backgroundColor: p.paper, paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.head}>
            <Text style={[styles.title, { color: p.paperInk }]}>Fill the bookcase</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Done">
              <Text style={{ color: p.accent, fontWeight: '700', fontSize: 15 }}>Done</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
            <View style={styles.top}>
              <View style={{ width: ROOM_BOOKCASE_SIZE.w * PREVIEW, height: ROOM_BOOKCASE_SIZE.h * PREVIEW }}>
                <View style={{ width: ROOM_BOOKCASE_SIZE.w, height: ROOM_BOOKCASE_SIZE.h, transform: [{ translateX: (ROOM_BOOKCASE_SIZE.w * (PREVIEW - 1)) / 2 }, { translateY: (ROOM_BOOKCASE_SIZE.h * (PREVIEW - 1)) / 2 }, { scale: PREVIEW }] }}>
                  <RoomBookcaseArt design={design} books={books} shelves={all} selectedShelf={shelf} onShelfPress={(r) => (setShelf(r), setMessage(null))} />
                </View>
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ color: p.paperInk, opacity: 0.75, fontSize: 13 }}>Tap a shelf, then add covers from your read books or knick-knacks below.</Text>
                <View style={styles.shelfChips}>
                  {all.map((_, r) => {
                    const on = r === shelf;
                    return (
                      <Pressable key={r} onPress={() => (setShelf(r), setMessage(null))} style={[styles.chip, { borderColor: on ? p.accent : p.wallTrim, backgroundColor: on ? p.accent : 'transparent' }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                        <Text style={{ color: on ? '#fff' : p.paperInk, fontSize: 12, fontWeight: '600' }}>Shelf {r + 1}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={[styles.meter, { backgroundColor: shade(p.paper, -0.1) }]} accessible accessibilityLabel={`Shelf ${shelf + 1} is ${used}% full`}>
                  <View style={{ width: `${Math.min(100, used)}%`, height: '100%', borderRadius: 4, backgroundColor: used >= 90 ? '#c0392b' : p.accent }} />
                </View>
                <Text style={{ color: p.paperInk, fontSize: 12, opacity: 0.7 }}>Shelf {shelf + 1}: {used}% full</Text>
                {all[shelf].length === 0 ? (
                  <Text style={{ color: p.paperInk, fontSize: 13, opacity: 0.6 }}>Nothing on this shelf yet.</Text>
                ) : (
                  all[shelf].map((t, i) => {
                    const waiting = row && !row.shown.some((s) => s.index === i);
                    return (
                      <View key={i} style={styles.thing}>
                        <Text style={{ flex: 1, color: p.paperInk, fontSize: 13, opacity: waiting ? 0.5 : 1 }} numberOfLines={1}>
                          {nameOf(t)}
                          {waiting ? ' (no room)' : ''}
                        </Text>
                        <Pressable onPress={() => take(i)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Take ${nameOf(t)} off the shelf`}>
                          <Icon name="close-circle" size={18} color={p.paperInk} style={{ opacity: 0.55 }} />
                        </Pressable>
                      </View>
                    );
                  })
                )}
                {!!row?.hidden && (
                  <Text style={{ color: p.paperInk, fontSize: 12, opacity: 0.65 }}>
                    {row.hidden === 1 ? 'One thing doesn’t' : `${row.hidden} things don’t`} fit in this bookcase style; {row.hidden === 1 ? 'it comes back' : 'they come back'} when there’s room.
                  </Text>
                )}
              </View>
            </View>

            {!!message && <Text style={[styles.message, { color: '#b3261e' }]}>{message}</Text>}

            <ScrollView horizontal contentContainerStyle={styles.tabs} showsHorizontalScrollIndicator={false}>
              {(['books', ...(Object.keys(KNICKKNACK_GROUPS) as KnickknackGroup[])] as const).map((t) => {
                const on = t === tab;
                return (
                  <Pressable key={t} onPress={() => setTab(t)} style={[styles.chip, { borderColor: on ? p.accent : p.wallTrim, backgroundColor: on ? p.accent : 'transparent' }]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: on ? '#fff' : p.paperInk }}>{t === 'books' ? 'Books you’ve read' : KNICKKNACK_GROUPS[t]}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {tab === 'books' ? (
              <View style={{ borderTopWidth: 1, borderTopColor: line, paddingTop: 8 }}>
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search your read books"
                  placeholderTextColor={shade(p.paperInk, 0.45)}
                  style={[styles.search, { color: p.paperInk, borderColor: p.wallTrim }]}
                />
                {read.length === 0 ? (
                  <Text style={{ color: p.paperInk, opacity: 0.6, fontSize: 13 }}>{query ? 'No read books match.' : 'Books you finish show up here, to put on the bookcase.'}</Text>
                ) : (
                  <ScrollView horizontal contentContainerStyle={styles.picks} showsHorizontalScrollIndicator={false}>
                    {read.map((b) => {
                      const there = onBookcase.has(b.id);
                      return (
                        <Pressable key={b.id} onPress={() => put({ book: b.id })} style={[styles.pick, there && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel={there ? `${b.title}, already on the bookcase` : `Put ${b.title} on shelf ${shelf + 1}`}>
                          <View style={{ height: PICK_ROW, justifyContent: 'flex-end' }}>
                            <Cover book={b} palette={p} spineStyle={design.spines.style} shelfHeight={PICK_ROW} />
                          </View>
                          <Text style={{ fontSize: 10, color: p.paperInk, width: 58, textAlign: 'center' }} numberOfLines={2}>{b.title}</Text>
                          {there && <Icon name="check-circle" size={16} color={p.accent} style={styles.tick} />}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            ) : (
              <ScrollView horizontal contentContainerStyle={[styles.picks, { borderTopWidth: 1, borderTopColor: line, paddingTop: 8 }]} showsHorizontalScrollIndicator={false}>
                {(Object.keys(KNICKKNACKS) as KnickknackKind[])
                  .filter((k) => KNICKKNACKS[k].group === tab)
                  .map((k) => (
                    <Pressable key={k} onPress={() => put({ knick: k })} style={[styles.knickPick, { borderColor: p.wallTrim, backgroundColor: shade(p.wall, -0.1) }]} accessibilityRole="button" accessibilityLabel={`Put ${KNICKKNACKS[k].name} on shelf ${shelf + 1}`}>
                      <View style={{ height: 56, justifyContent: 'flex-end', alignItems: 'center' }}>
                        <KnickknackArt kind={k} scale={0.65} accent={p.accent} />
                      </View>
                      <Text style={{ fontSize: 10, color: p.ink, textAlign: 'center' }} numberOfLines={1}>{KNICKKNACKS[k].name}</Text>
                    </Pressable>
                  ))}
              </ScrollView>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '92%', width: '100%', maxWidth: 720, alignSelf: 'center', borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 16, paddingTop: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  title: { fontFamily: serif, fontSize: 20, fontWeight: '700' },
  top: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  shelfChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  meter: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  thing: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  message: { fontSize: 13, marginTop: 10 },
  tabs: { gap: 6, marginTop: 12, marginBottom: 8 },
  search: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 14, marginBottom: 8 },
  picks: { gap: 8, paddingBottom: 4 },
  pick: { alignItems: 'center', gap: 3, width: 62 },
  tick: { position: 'absolute', top: 2, right: 2 },
  knickPick: { alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 6, width: 76 },
});
