import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Flames, Icon, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { shelfLabel } from '@/lib/queries';
import type { Book } from '@/lib/types';

export function BookRow({ book, showStatus = true }: { book: Book; showStatus?: boolean }) {
  const p = usePalette();
  const { library } = useLibrary();
  const status = shelfLabel(book.status, library);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/book/[id]', params: { id: book.id } })}
      style={({ pressed }) => [styles.row, { borderBottomColor: shade(p.paper, -0.12), opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ flex: 1 }}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: p.paperInk, flexShrink: 1 }]} numberOfLines={2}>{book.title}</Text>
          {book.signed && <SignedMark />}
        </View>
        <Text style={{ color: p.paperInk, opacity: 0.7 }} numberOfLines={1}>
          {book.author || 'Unknown author'}
          {showStatus ? ` · ${status}` : ''}
          {book.status === 'read' && book.finished_on ? ` · ${book.finished_on}` : ''}
        </Text>
      </View>
      {book.spice ? <Flames value={book.spice} size={13} /> : null}
      {book.owned && <Icon name="bookshelf" size={18} color={p.accent} accessibilityLabel="Owned" />}
    </Pressable>
  );
}

const GOLD = '#c9a13b';

/** A little gold "S" by the title of a signed copy. */
export function SignedMark({ size = 18 }: { size?: number }) {
  return (
    <View accessible accessibilityLabel="Signed" style={[styles.mark, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.markText, { fontSize: size * 0.62 }]}>S</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mark: { backgroundColor: GOLD, borderWidth: 1, borderColor: '#8a6a1c', alignItems: 'center', justifyContent: 'center' },
  markText: { fontFamily: serif, fontWeight: '800', color: '#fff8e4', includeFontPadding: false },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  title: { fontFamily: serif, fontSize: 16, fontWeight: '600' },
});
