// Pickers for the podium room's rug and curtains, shared by the decorating tray and Customize.
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CURTAIN_COLORS, CURTAIN_STYLES, curtainColor, PALETTES, RUGS, shade, WOODS, type CurtainStyleId, type Design, type RugId } from '@/lib/design';

import { CurtainSwatch } from './Curtain';
import { RugSwatch } from './Rugs';

/** Backdrops with no window of their own to hang curtains at. */
const NO_WINDOW: Design['backdrop'][] = ['hearth', 'rose_window', 'chandelier', 'sunburst'];

/** Whether the room has a window the curtains would hang at. */
export const roomHasWindow = (design: Design) =>
  (!NO_WINDOW.includes(design.backdrop) && !design.roomHide.feature) || design.roomItems.some((it) => it.kind === 'window');

type Props = { design: Design; onChange: (change: (d: Design) => Design) => void; ink: string; border: string; accent: string };

export function RugPicker({ design, onChange, ink, border, accent }: Props) {
  const pal = PALETTES[design.palette];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {(Object.keys(RUGS) as RugId[]).map((r) => {
        const on = r === design.rug;
        return (
          <Pressable
            key={r}
            onPress={() => onChange((d) => ({ ...d, rug: r }))}
            style={[styles.card, { borderColor: on ? accent : border, borderWidth: on ? 2 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={RUGS[r]}
            accessibilityState={{ selected: on }}>
            <RugSwatch kind={r} palette={pal} width={88} />
            <Text style={[styles.label, { color: ink, fontWeight: on ? '700' : '400' }]} numberOfLines={1}>{RUGS[r]}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function CurtainPicker({ design, onChange, ink, border, accent }: Props) {
  const wood = WOODS[design.wood];
  const color = curtainColor(design);
  const set = (patch: Partial<Design['curtains']>) => onChange((d) => ({ ...d, curtains: { ...d.curtains, ...patch } }));
  return (
    <View>
      {!roomHasWindow(design) && (
        <Text style={[styles.note, { color: ink }]}>This room has no window yet. Add one from Wall, or pick a window backdrop, and the curtains will hang there.</Text>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {(Object.keys(CURTAIN_STYLES) as CurtainStyleId[]).map((c) => {
          const on = c === design.curtains.style;
          return (
            <Pressable
              key={c}
              onPress={() => set({ style: c })}
              style={[styles.card, { borderColor: on ? accent : border, borderWidth: on ? 2 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={CURTAIN_STYLES[c]}
              accessibilityState={{ selected: on }}>
              <CurtainSwatch style={c} color={color} rod={wood} width={72} />
              <Text style={[styles.label, { color: ink, fontWeight: on ? '700' : '400' }]} numberOfLines={1}>{CURTAIN_STYLES[c]}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {design.curtains.style !== 'none' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.row, { marginTop: 8 }]}>
          {CURTAIN_COLORS.map((c) => {
            const on = c.color === design.curtains.color;
            const fill = c.color ?? PALETTES[design.palette].accent;
            return (
              <Pressable key={c.name} onPress={() => set({ color: c.color })} style={styles.colour} accessibilityRole="button" accessibilityLabel={`${c.name} curtains`} accessibilityState={{ selected: on }}>
                <View style={[styles.dot, { backgroundColor: fill, borderColor: on ? accent : shade(fill, -0.3), borderWidth: on ? 3 : 1 }]} />
                <Text style={[styles.colourName, { color: ink }]} numberOfLines={1}>{c.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8 },
  card: { alignItems: 'center', borderRadius: 8, padding: 4, width: 98 },
  label: { fontSize: 11, marginTop: 3, textAlign: 'center' },
  note: { fontSize: 12, opacity: 0.8, marginBottom: 6 },
  colour: { alignItems: 'center', width: 54 },
  dot: { width: 28, height: 28, borderRadius: 14 },
  colourName: { fontSize: 10, marginTop: 2 },
});
