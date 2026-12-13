// Pickers shared by setup and customize: vibe, wood, palette and bookcase style.
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { entries, Icon, OptionPicker, usePalette } from '@/components/ui';
import { ROOM, RoomPicture, type Crop } from '@/components/library/RoomPicture';
import { Bookcase, geometry } from '@/components/library/Bookcase';
import { BACKDROPS, BOOKCASE_GROUPS, BOOKCASE_STYLES, designFromVibe, doorExtras, PALETTES, shade, VIBES, WOODS, type BackdropId, type BookcaseStyleId, type Design, type PaletteId, type VibeId, type WoodId, VIBE_RUGS } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { SAMPLE_BOOKS } from '@/lib/sample';

export const woodOptions = (Object.keys(WOODS) as WoodId[]).map((id) => ({ id, label: WOODS[id].name }));
export const bookcaseOptions = entries(BOOKCASE_STYLES);

// Each vibe card is a little window into that vibe's room (its window or fireplace, panelling and
// floor) with the vibe's own bookcase standing on the floorboards beside it.
// The slice of the room a vibe card shows: the window or fireplace a little left of middle, and the
// bookcase in its own corner, cut off by the card's edge.
const VIBE_CROP: Crop = { x: 30, y: 62, w: 560, h: 440 };
const CASE_W = 150;
const CASE_ROW = 66;
const CASE_X = VIBE_CROP.x + 462;

function VibeRoom({ id, width }: { id: VibeId; width: number }) {
  const look = designFromVibe(id);
  const caseH = geometry(look.bookcaseStyle, CASE_W, 3, CASE_ROW).height;
  const caseFoot = ROOM.floor + 30; // a step in front of the wall
  return (
    <RoomPicture design={look} width={width} crop={VIBE_CROP} still>
      <View style={[styles.roomShadow, { left: CASE_X - 12, top: caseFoot - 8, width: CASE_W + 24 }]} />
      <View style={{ position: 'absolute', left: CASE_X, top: caseFoot - caseH, width: CASE_W }}>
        <Bookcase shelf="read" books={SAMPLE_BOOKS} design={look} rowHeight={CASE_ROW} minRows={3} rows={3} />
      </View>
    </RoomPicture>
  );
}

export function VibePicker({ value, onChange }: { value: VibeId; onChange: (v: VibeId) => void }) {
  return (
    <View style={styles.grid}>
      {(Object.keys(VIBES) as VibeId[]).map((id) => {
        const v = VIBES[id];
        const pal = PALETTES[v.preset.palette];
        return (
          <RoomCard key={id} on={id === value} label={v.name} sub={v.blurb} wall={pal.wall} ink={pal.ink} wood={WOODS[v.preset.wood].base} onPress={() => onChange(id)} picture={(w) => <VibeRoom id={id} width={w} />} />
        );
      })}
      <GridFiller />
    </View>
  );
}

/** Empty cards at the end of a grid, so a card alone on the last row is no wider than the rest. */
const GridFiller = () => (
  <>
    <View style={[styles.vibe, styles.filler]} />
    <View style={[styles.vibe, styles.filler]} />
  </>
);

/** A card that shows a picture of a room above its name, with a tick when chosen. */
function RoomCard({ on, label, sub, wall, ink, wood, onPress, picture }: { on: boolean; label: string; sub?: string; wall: string; ink: string; wood: string; onPress: () => void; picture: (width: number) => ReactNode }) {
  const p = usePalette();
  const [width, setWidth] = useState(0);
  return (
    <Pressable
      onPress={onPress}
      onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width) - 6)}
      accessibilityRole="button"
      accessibilityLabel={sub ? `${label}: ${sub}` : label}
      accessibilityState={{ selected: on }}
      style={[styles.vibe, { backgroundColor: shade(wall, -0.22), borderColor: on ? p.accent : shade(p.paper, -0.12) }]}>
      {width > 0 && picture(width)}
      <View style={[styles.vibeLabel, { backgroundColor: shade(wall, -0.22), borderTopColor: wood }, !sub && { minHeight: 0 }]}>
        <Text style={[styles.vibeName, { color: ink }]} numberOfLines={1}>{label}</Text>
        {!!sub && <Text style={[styles.vibeBlurb, { color: ink }]} numberOfLines={2}>{sub}</Text>}
      </View>
      {on && (
        <View style={[styles.tick, { backgroundColor: p.accent }]}>
          <Icon name="check" size={14} color="#fff" />
        </View>
      )}
    </Pressable>
  );
}

// Backdrop cards show the middle of the room: the window or fireplace and the floor in front of it.
const BACKDROP_CROP: Crop = { x: 50, y: 66, w: 500, h: 440 };

/** Backdrop picker: a little picture of the room with each backdrop, in your own colours and wood. */
export function BackdropPicker({ design, value, onChange }: { design: Design; value: BackdropId; onChange: (v: BackdropId) => void }) {
  const pal = PALETTES[design.palette];
  return (
    <View style={styles.grid}>
      {(Object.keys(BACKDROPS) as BackdropId[]).map((id) => (
        <RoomCard key={id} on={id === value} label={BACKDROPS[id]} wall={pal.wall} ink={pal.ink} wood={WOODS[design.wood].base} onPress={() => onChange(id)} picture={(w) => <RoomPicture design={{ ...design, backdrop: id, roomHide: {} }} width={w} crop={BACKDROP_CROP} still />} />
      ))}
      <GridFiller />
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

/** Switching vibe re-applies its look but keeps per-bookcase choices, decorations and the door's plaque wording. */
export const applyVibe = (d: Design, vibe: VibeId): Design => {
  const p = VIBES[vibe].preset;
  return { ...d, vibe, wood: p.wood, palette: p.palette, bookcaseStyle: p.bookcaseStyle, door: { ...doorExtras(p.door.style), plaque: d.door.plaque, ...p.door, plaqueText: d.door.plaqueText }, podium: { ...p.podium }, spines: { ...p.spines }, dagger: { ...p.dagger }, backdrop: p.backdrop, rug: VIBE_RUGS[vibe] };
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  vibe: { width: 160, flexGrow: 1, flexBasis: 160, maxWidth: 260, borderRadius: 12, borderWidth: 3, overflow: 'hidden' },
  filler: { height: 0, borderWidth: 0, marginBottom: -10 },
  vibeLabel: { borderTopWidth: 3, paddingHorizontal: 10, paddingTop: 7, paddingBottom: 9, minHeight: 62 },
  vibeName: { fontFamily: serif, fontWeight: '700', fontSize: 15 },
  vibeBlurb: { fontSize: 12, opacity: 0.8, marginTop: 1 },
  roomShadow: { position: 'absolute', height: 14, borderRadius: 40, backgroundColor: 'rgba(0,0,0,0.35)' },
  tick: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  paletteRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  palette: { borderWidth: 2, borderRadius: 10, padding: 8, alignItems: 'center' },
  groupName: { fontFamily: serif, fontSize: 14, fontWeight: '700', marginBottom: 6, opacity: 0.8 },
  shapeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  shape: { width: 104, alignItems: 'center', borderWidth: 2, borderRadius: 10, paddingTop: 6, paddingBottom: 6 },
  thumbBox: { width: THUMB_BOX, height: THUMB_BOX, alignItems: 'center', justifyContent: 'flex-end' },
  shapeName: { fontSize: 12, marginTop: 4 },
  dot: { width: 16, height: 16, borderRadius: 8, marginRight: -4, borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)' },
});
