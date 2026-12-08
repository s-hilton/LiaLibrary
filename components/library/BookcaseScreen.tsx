import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { bookcaseLook, KNICKKNACKS, PALETTES, shade, type Knickknack, type KnickknackKind } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { shelfBooks, shelfLabel } from '@/lib/queries';
import type { ShelfKey } from '@/lib/types';

import { ARROW_SPACE, Bookcase, bookcasePages } from './Bookcase';
import { KnickknackArt } from './Knickknack';
import { TopBar } from './TopBar';

function Ctl({ icon, label, bg, color, onPress }: { icon: IconName; label: string; bg: string; color: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.ctl, { backgroundColor: bg }]} accessibilityLabel={label}>
      <Icon name={icon} size={22} color={color} />
    </Pressable>
  );
}

const newId = () => Math.random().toString(36).slice(2, 10);

export function BookcaseScreen({ shelf }: { shelf: ShelfKey }) {
  const { books, design, library, updateDesign } = useLibrary();
  const params = useLocalSearchParams<{ decorate?: string }>();
  const [decorating, setDecorating] = useState(!!params.decorate);
  // "Decorate this bookcase" from Customize passes a fresh ?decorate= value each time.
  const [seenDecorate, setSeenDecorate] = useState(params.decorate);
  if (params.decorate !== seenDecorate) {
    setSeenDecorate(params.decorate);
    if (params.decorate) setDecorating(true);
  }
  const [selected, setSelected] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const palette = PALETTES[design.palette];
  const onShelf = shelfBooks(books, shelf);
  const label = shelfLabel(shelf, library?.custom_shelf_name);
  const shelfBack = bookcaseLook(design, shelf).back;

  // Mirror the bookcase's own layout: it narrows by the arrow columns once there is a second fill.
  const pagesWide = width ? bookcasePages(shelf, onShelf, design, width) : [];
  const pages = pagesWide.length > 1 ? bookcasePages(shelf, onShelf, design, width - ARROW_SPACE * 2) : pagesWide;
  const rows = pages[Math.min(page, pages.length - 1)] ?? [];
  const chosen = design.knickknacks.find((k) => k.id === selected && (k.page ?? 0) === page) ?? null;

  const save = (change: (all: Knickknack[]) => Knickknack[]) =>
    updateDesign((d) => ({ ...d, knickknacks: change(d.knickknacks) }));

  const add = (kind: KnickknackKind) => {
    const k: Knickknack = { id: newId(), kind, shelf, page, row: 0, slot: rows[0]?.length ?? 0 };
    save((all) => [...all, k]);
    setSelected(k.id);
  };

  const move = (dx: number, dy: number) => {
    if (!chosen) return;
    const rowItems = rows[chosen.row] ?? [];
    const current = Math.max(0, rowItems.findIndex((it) => it.type === 'knick' && it.k.id === chosen.id));
    // Pin every decoration on this row to where it is drawn now, so positions stay unambiguous.
    const drawnAt = new Map<string, number>();
    rowItems.forEach((it, i) => it.type === 'knick' && drawnAt.set(it.k.id, i));
    const pin = (k: Knickknack) => (drawnAt.has(k.id) ? { ...k, slot: drawnAt.get(k.id)! } : k);

    if (dy === 0) {
      const target = Math.max(0, Math.min(rowItems.length - 1, current + dx));
      if (target === current) return;
      const neighbour = rowItems[target];
      save((all) =>
        all.map((k) => {
          if (k.id === chosen.id) return { ...k, slot: target };
          if (neighbour.type === 'knick' && k.id === neighbour.k.id) return { ...k, slot: current };
          return pin(k);
        })
      );
    } else {
      const row = Math.max(0, Math.min(rows.length - 1, chosen.row + dy));
      if (row === chosen.row) return;
      save((all) => all.map((k) => (k.id === chosen.id ? { ...k, row, slot: current } : pin(k))));
    }
  };

  const remove = () => {
    if (!chosen) return;
    save((all) => all.filter((k) => k.id !== chosen.id));
    setSelected(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.wall }}>
      <TopBar />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.titleRow}>
          <View style={[styles.plaque, { backgroundColor: shade(palette.wallTrim, -0.1), borderColor: '#c9a24a' }]}>
            <Text style={[styles.plaqueText, { color: palette.ink }]}>{label}</Text>
            <Text style={[styles.plaqueCount, { color: palette.ink }]}>
              {onShelf.length} {onShelf.length === 1 ? 'book' : 'books'}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setDecorating((v) => !v);
              setSelected(null);
            }}
            style={[styles.decorate, { borderColor: palette.ink }]}
            accessibilityRole="button">
            <Icon name={decorating ? 'check' : 'flower-tulip-outline'} size={16} color={palette.ink} />
            <Text style={{ color: palette.ink, fontWeight: '600' }}>{decorating ? 'Done' : 'Decorate'}</Text>
          </Pressable>
        </View>

        <View style={styles.case} onLayout={(e) => e.nativeEvent.layout.width > 0 && setWidth(Math.floor(e.nativeEvent.layout.width))}>
          <Bookcase
            shelf={shelf}
            books={onShelf}
            design={design}
            onPageChange={setPage}
            onBookPress={decorating ? undefined : (b) => router.push({ pathname: '/book/[id]', params: { id: b.id } })}
            selectedKnickknack={selected}
            onKnickknackPress={decorating ? (k) => setSelected(k.id === selected ? null : k.id) : undefined}
          />
        </View>

        {onShelf.length === 0 && !decorating && (
          <Text style={[styles.empty, { color: palette.ink }]}>
            {shelf === 'tbr'
              ? 'Nothing on your TBR yet. Tap the star to discover books, or the book-plus icon to add one.'
              : `No books here yet. Books marked “${label}” will be shelved here.`}
          </Text>
        )}
      </ScrollView>

      {decorating && (
        <View style={[styles.tray, { backgroundColor: shade(palette.paper, -0.03), borderTopColor: palette.wallTrim }]}>
          {chosen ? (
            <View style={styles.ctlRow}>
              <Text style={{ color: palette.paperInk, fontWeight: '700', marginRight: 6 }}>{KNICKKNACKS[chosen.kind]}</Text>
              <Ctl bg={palette.paper} color={palette.paperInk} icon="arrow-left" label="Move left" onPress={() => move(-1, 0)} />
              <Ctl bg={palette.paper} color={palette.paperInk} icon="arrow-right" label="Move right" onPress={() => move(1, 0)} />
              <Ctl bg={palette.paper} color={palette.paperInk} icon="arrow-up" label="Move up a shelf" onPress={() => move(0, -1)} />
              <Ctl bg={palette.paper} color={palette.paperInk} icon="arrow-down" label="Move down a shelf" onPress={() => move(0, 1)} />
              <Ctl bg={palette.paper} color={palette.paperInk} icon="trash-can-outline" label="Remove" onPress={remove} />
            </View>
          ) : (
            <Text style={{ color: palette.paperInk, opacity: 0.7, marginBottom: 6 }}>Tap a decoration on the shelves to move it, or add one:</Text>
          )}
          <ScrollView horizontal contentContainerStyle={styles.kinds} showsHorizontalScrollIndicator={false}>
            {(Object.keys(KNICKKNACKS) as KnickknackKind[]).map((kind) => (
              <Pressable key={kind} onPress={() => add(kind)} style={[styles.kind, { borderColor: palette.wallTrim, backgroundColor: shelfBack }]} accessibilityLabel={`Add ${KNICKKNACKS[kind]}`}>
                <KnickknackArt kind={kind} scale={0.7} accent={palette.accent} />
                <Text style={{ fontSize: 11, color: '#f3e9d6' }}>{KNICKKNACKS[kind]}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40, alignItems: 'center' },
  titleRow: { width: '100%', maxWidth: 820, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  plaque: { borderWidth: 2, borderRadius: 6, paddingHorizontal: 14, paddingVertical: 6 },
  plaqueText: { fontFamily: serif, fontSize: 22, fontWeight: '700' },
  plaqueCount: { fontSize: 12, opacity: 0.75 },
  decorate: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  case: { width: '100%', maxWidth: 820 },
  empty: { marginTop: 18, textAlign: 'center', opacity: 0.8, maxWidth: 420 },
  tray: { borderTopWidth: 2, padding: 10 },
  ctlRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
  ctl: { padding: 8, borderRadius: 8 },
  kinds: { gap: 8 },
  kind: { alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 6, minWidth: 64 },
});
