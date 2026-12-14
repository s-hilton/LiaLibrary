import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { shade, type BookSort, type Palette } from '@/lib/design';
import { serif } from '@/lib/fonts';

const OPTIONS: { id: BookSort; label: string; about: string; icon: IconName }[] = [
  { id: 'added', label: 'Date added', about: 'Oldest first; a series stays together', icon: 'calendar-clock-outline' },
  { id: 'title', label: 'Title', about: 'A to Z, leaving out “The”, “A” and “An”', icon: 'sort-alphabetical-ascending' },
  { id: 'author', label: 'Author’s last name', about: 'A to Z; each author’s series in order', icon: 'account-outline' },
  { id: 'free', label: 'Free move', about: 'Drag books to any shelf; the others make room', icon: 'gesture-swipe' },
];

/**
 * What the little filter button on a bookcase opens: how its books are put in order. Free move lets
 * you drag them anywhere on the shelves; "Move books" goes back to dragging later.
 */
export function ArrangeSheet({ open, sort, palette, onChoose, onMoveBooks, onClose }: { open: boolean; sort: BookSort; palette: Palette; onChoose: (sort: BookSort) => void; onMoveBooks: () => void; onClose: () => void }) {
  const ink = palette.paperInk;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        {/* A press on the card itself doesn't close it. */}
        <Pressable style={[styles.card, { backgroundColor: palette.paper, borderColor: palette.wallTrim }]} onPress={() => {}} accessible={false}>
          <View style={styles.head}>
            <Text style={[styles.title, { color: ink }]}>Arrange books</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <Icon name="close" size={22} color={ink} />
            </Pressable>
          </View>
          {OPTIONS.map((o) => {
            const on = o.id === sort;
            return (
              <Pressable
                key={o.id}
                onPress={() => onChoose(o.id)}
                style={[styles.option, { borderColor: on ? palette.accent : shade(palette.paper, -0.12), backgroundColor: on ? palette.accent + '1f' : 'transparent' }]}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${o.label}. ${o.about}`}>
                <Icon name={o.icon} size={22} color={on ? palette.accent : ink} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: ink }]}>{o.label}</Text>
                  <Text style={[styles.about, { color: ink }]}>{o.about}</Text>
                </View>
                {on && <Icon name="check" size={20} color={palette.accent} />}
              </Pressable>
            );
          })}
          {sort === 'free' && (
            <Pressable onPress={onMoveBooks} style={[styles.move, { backgroundColor: palette.accent }]} accessibilityRole="button">
              <Icon name="cursor-move" size={18} color="#fff" />
              <Text style={styles.moveText}>Move books</Text>
            </Pressable>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,6,4,0.55)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 420, borderRadius: 14, borderWidth: 1, padding: 16, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { fontFamily: serif, fontSize: 22, fontWeight: '700' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  label: { fontWeight: '700', fontSize: 15 },
  about: { fontSize: 12, opacity: 0.7, marginTop: 1 },
  move: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, paddingVertical: 10, marginTop: 4 },
  moveText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
