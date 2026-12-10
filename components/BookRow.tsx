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
        <Text style={[styles.title, { color: p.paperInk }]} numberOfLines={2}>{book.title}</Text>
        <Text style={{ color: p.paperInk, opacity: 0.7 }} numberOfLines={1}>
          {book.author || 'Unknown author'}
          {showStatus ? ` · ${status}` : ''}
          {book.status === 'read' && book.finished_on ? ` · ${book.finished_on}` : ''}
        </Text>
      </View>
      {book.spice ? <Flames value={book.spice} size={13} /> : null}
      {book.signed && <Icon name="signature-freehand" size={18} color={p.accent} accessibilityLabel="Signed" />}
      {book.owned && <Icon name="bookshelf" size={18} color={p.accent} accessibilityLabel="Owned" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  title: { fontFamily: serif, fontSize: 16, fontWeight: '600' },
});
