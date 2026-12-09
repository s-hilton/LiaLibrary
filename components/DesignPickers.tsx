// Pickers shared by setup and customize: vibe, wood, palette and bookcase style.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { entries, OptionPicker, usePalette } from '@/components/ui';
import { Bookcase, geometry } from '@/components/library/Bookcase';
import { BOOKCASE_GROUPS, BOOKCASE_STYLES, designFromVibe, PALETTES, shade, VIBES, WOODS, type BookcaseStyleId, type Design, type PaletteId, type VibeId, type WoodId } from '@/lib/design';
import { serif } from '@/lib/fonts';

export const woodOptions = (Object.keys(WOODS) as WoodId[]).map((id) => ({ id, label: WOODS[id].name }));
export const bookcaseOptions = entries(BOOKCASE_STYLES);

export function VibePicker({ value, onChange }: { value: VibeId; onChange: (v: VibeId) => void }) {
  const p = usePalette();
  return (
    <View style={styles.grid}>
      {(Object.keys(VIBES) as VibeId[]).map((id) => {
        const v = VIBES[id];
        const pal = PALETTES[v.preset.palette];
        const on = id === value;
        return (
          <Pressable key={id} onPress={() => onChange(id)} style={[styles.vibe, { backgroundColor: pal.wall, borderColor: on ? p.accent : 'transparent' }]} accessibilityState={{ selected: on }}>
            <View style={styles.swatches}>
              {pal.spines.slice(0, 5).map((c) => <View key={c} style={[styles.miniSpine, { backgroundColor: c }]} />)}
            </View>
            <View style={[styles.shelf, { backgroundColor: WOODS[v.preset.wood].base }]} />
            <Text style={[styles.vibeName, { color: pal.ink }]}>{v.name}</Text>
            <Text style={[styles.vibeBlurb, { color: pal.ink }]}>{v.blurb}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PalettePicker({ value, onChange }: { value: PaletteId; onChange: (v: PaletteId) => void }) {
  const p = usePalette();
  return (
    <View style={styles.paletteRow}>
      {(Object.keys(PALETTES) as PaletteId[]).map((id) => {
        const pal = PALETTES[id];
        const on = id === value;
        return (
          <Pressable key={id} onPress={() => onChange(id)} style={[styles.palette, { borderColor: on ? p.accent : shade(p.paper, -0.15) }]} accessibilityState={{ selected: on }}>
            <View style={{ flexDirection: 'row' }}>
              {[pal.wall, pal.accent, ...pal.spines.slice(0, 3)].map((c, i) => <View key={i} style={[styles.dot, { backgroundColor: c }]} />)}
            </View>
            <Text style={{ color: p.paperInk, fontSize: 12, marginTop: 4 }}>{pal.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const WoodPicker = ({ value, onChange }: { value: WoodId; onChange: (v: WoodId) => void }) => (
  <OptionPicker options={woodOptions} value={value} onChange={onChange} swatch={(id) => WOODS[id].base} />
);

const THUMB_W = 150; // drawn at this width, then scaled down
const THUMB_ROW = 34;
const THUMB_BOX = 92;
const fallbackDesign = designFromVibe('cozy_cottage');

/** Shape picker: a little drawing of every bookcase shape, grouped by mood. */
export function BookcaseStylePicker({ value, onChange, design, wood }: { value: BookcaseStyleId; onChange: (v: BookcaseStyleId) => void; design?: Design; wood?: WoodId }) {
  const p = usePalette();
  const base = design ?? fallbackDesign;
  return (
    <View style={{ gap: 12 }}>
      {BOOKCASE_GROUPS.map((group) => (
        <View key={group.name}>
          <Text style={[styles.groupName, { color: p.paperInk }]}>{group.name}</Text>
          <View style={styles.shapeRow}>
            {group.styles.map((id) => {
              const on = id === value;
              const h = geometry(id, THUMB_W, 3, THUMB_ROW).height;
              const scale = Math.min(THUMB_BOX / THUMB_W, THUMB_BOX / h);
              const look: Design = { ...base, wood: wood ?? base.wood, bookcaseStyle: id, bookcases: {}, knickknacks: [] };
              return (
                <Pressable
                  key={id}
                  onPress={() => onChange(id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${BOOKCASE_STYLES[id]} bookcase`}
                  accessibilityState={{ selected: on }}
                  style={[styles.shape, { borderColor: on ? p.accent : shade(p.paper, -0.12), backgroundColor: on ? shade(p.paper, -0.05) : 'transparent' }]}>
                  <View style={styles.thumbBox} pointerEvents="none">
                    <View style={{ width: THUMB_W * scale, height: h * scale, overflow: 'hidden' }}>
                      <View style={{ width: THUMB_W, transform: [{ scale }], transformOrigin: 'top left' }}>
                        <Bookcase shelf="read" books={[]} design={look} rowHeight={THUMB_ROW} minRows={3} />
                      </View>
                    </View>
                  </View>
                  <Text style={[styles.shapeName, { color: p.paperInk, fontWeight: on ? '700' : '400' }]} numberOfLines={1}>{BOOKCASE_STYLES[id]}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Switching vibe re-applies its look but keeps per-bookcase choices and decorations. */
export const applyVibe = (d: Design, vibe: VibeId): Design => {
  const p = VIBES[vibe].preset;
  return { ...d, vibe, wood: p.wood, palette: p.palette, bookcaseStyle: p.bookcaseStyle, door: { ...p.door }, podium: { ...p.podium }, spines: { ...p.spines }, dagger: { ...p.dagger }, backdrop: p.backdrop };
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  vibe: { width: 160, flexGrow: 1, maxWidth: 260, borderRadius: 10, borderWidth: 3, padding: 10 },
  swatches: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 34 },
  miniSpine: { width: 10, height: 30, borderRadius: 1 },
  shelf: { height: 5, marginBottom: 8 },
  vibeName: { fontFamily: serif, fontWeight: '700', fontSize: 15 },
  vibeBlurb: { fontSize: 12, opacity: 0.75 },
  paletteRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  palette: { borderWidth: 2, borderRadius: 10, padding: 8, alignItems: 'center' },
  groupName: { fontFamily: serif, fontSize: 14, fontWeight: '700', marginBottom: 6, opacity: 0.8 },
  shapeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  shape: { width: 104, alignItems: 'center', borderWidth: 2, borderRadius: 10, paddingTop: 6, paddingBottom: 6 },
  thumbBox: { width: THUMB_BOX, height: THUMB_BOX, alignItems: 'center', justifyContent: 'flex-end' },
  shapeName: { fontSize: 12, marginTop: 4 },
  dot: { width: 16, height: 16, borderRadius: 8, marginRight: -4, borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)' },
});
