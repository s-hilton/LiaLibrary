// The things placed in the podium room, and the tray for decorating it: add paintings, furniture
// and the rest, drag them where they should go, resize, flip or remove them, choose the rug and
// curtains, and take out or bring back the theme's own centrepiece.
import { useRef, useState } from 'react';
import { type GestureResponderEvent, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useLibrary } from '@/lib/library';
import { BACKDROPS, PALETTES, PHOTO_FRAMES, ROOM_ITEM_GROUPS, ROOM_ITEMS, shade, type Design, type PhotoFrameId, type RoomItem, type RoomItemGroup, type RoomItemKind } from '@/lib/design';
import { pickRoomPhoto } from '@/lib/roomPhotos';
import type { Book } from '@/lib/types';

import { DRINK_SCALE, isDrinkKind, restDrink, spotForDrink, standingOn } from './RoomDrinks';
import { itemSize, RoomThing } from './RoomItems';
import { RoomBookcaseEditor } from './RoomBookcaseEditor';
import { CurtainPicker, RugPicker } from './RoomPickers';

/** How big items are drawn in a room `width` wide: their usual size on a phone, a little larger on big screens. */
export function roomUnit(width: number) {
  return Math.max(0.8, Math.min(1.6, width / 420));
}

type LayerProps = {
  design: Design;
  width: number;
  height: number;
  decorating: boolean;
  /** How much the room is scaled on screen, so drags move items by the right amount. */
  zoom?: number;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** Items moved to new places (a table may carry the drinks on it). */
  onMove: (moves: { id: string; x: number; y: number }[]) => void;
  /** A decoration is being dragged (true) or let go (false): the room shouldn't scroll meanwhile. */
  onDragging?: (on: boolean) => void;
  /** The room owner's books, for what stands on a bookcase's shelves. */
  books?: Book[];
  /** A book on a bookcase's shelves was tapped (not while decorating). */
  onBookPress?: (book: Book) => void;
};

type Room = { width: number; height: number; unit: number };

/**
 * The room's items from back to front. Lower in the room is nearer, unless one has been brought
 * forward or sent back (its `z`); a drink on a table or desk is drawn just in front of it.
 */
export function drawOrder(all: RoomItem[], room: Room) {
  const under = new Map(all.filter((it) => isDrinkKind(it.kind)).map((it) => [it.id, standingOn(it, all, itemSize, room)]));
  const key = (it: RoomItem): number => {
    if (it.z != null) return it.z;
    const table = under.get(it.id);
    return table ? key(table) + 0.0001 : it.y;
  };
  return { items: [...all].sort((a, b) => key(a) - key(b)), key, under };
}

/** Where an item is drawn, in the room's pixels. */
function box(it: RoomItem, room: Room) {
  const s = room.unit * it.scale;
  const { w, h } = itemSize(it.kind, it);
  const left = it.x * room.width - (w * s) / 2;
  const bottom = it.y * room.height;
  return { left, right: left + w * s, top: bottom - h * s, bottom };
}
const overlap = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * The new `z` that puts item `id` just in front of (dir 1) or behind (dir -1) the next thing it
 * overlaps that way, or null if nothing overlaps it on that side.
 */
export function restack(all: RoomItem[], id: string, dir: 1 | -1, room: Room): number | null {
  const { items, key } = drawOrder(all, room);
  const i = items.findIndex((it) => it.id === id);
  if (i < 0) return null;
  const mine = box(items[i], room);
  let j = i + dir;
  while (j >= 0 && j < items.length && !overlap(mine, box(items[j], room))) j += dir;
  if (j < 0 || j >= items.length) return null;
  // Halfway between it and whatever comes after it (or before it), so nothing else changes place.
  const here = key(items[j]);
  const beyond = items[j + dir] && items[j + dir].id !== id ? key(items[j + dir]) : here + dir * 0.02;
  const z = Math.abs(beyond - here) > 1e-6 ? (here + beyond) / 2 : here + dir * 1e-4;
  return z;
}

/** Every placed item, nearer ones drawn in front (see drawOrder). Fills its parent. */
export function RoomItemsLayer({ design, width, height, decorating, zoom = 1, selected, onSelect, onMove, onDragging, books, onBookPress }: LayerProps) {
  if (width <= 0) return null;
  const room = { width, height, unit: roomUnit(width) };
  const { items, under } = drawOrder(design.roomItems, room);
  const move = (id: string, x: number, y: number) => {
    const it = design.roomItems.find((i) => i.id === id);
    if (!it) return;
    // A drink let go near a table top settles onto it.
    if (isDrinkKind(it.kind)) {
      const rest = restDrink(x, y, design.roomItems, itemSize, room, id);
      return onMove([{ id, x: rest.x, y: rest.y }]);
    }
    // Moving a table or desk takes the drinks on it along.
    const carried = [...under].filter(([, table]) => table?.id === id).flatMap(([drinkId]) => design.roomItems.filter((d) => d.id === drinkId));
    onMove([{ id, x, y }, ...carried.map((d) => ({ id: d.id, x: d.x + (x - it.x), y: d.y + (y - it.y) }))]);
  };
  return (
    <View pointerEvents={decorating || onBookPress ? 'box-none' : 'none'} style={StyleSheet.absoluteFill}>
      {items.map((it) => (
        <PlacedItem key={it.id} item={it} design={design} width={width} height={height} decorating={decorating} zoom={zoom} selected={it.id === selected} onSelect={onSelect} onMove={move} onDragging={onDragging} books={books} onBookPress={onBookPress} />
      ))}
    </View>
  );
}

/** How far a finger may wander and still count as a tap. */
const TAP_SLOP = 8;

/**
 * A decoration in the room. While decorating, a tap picks it; only the picked one can be dragged, so
 * a swipe that starts on (or crosses) any other just looks around the room, and nothing moves that
 * you didn't mean to move.
 */
function PlacedItem({ item, design, width, height, decorating, zoom = 1, selected, onSelect, onMove, onDragging, books, onBookPress }: { item: RoomItem; onMove: (id: string, x: number, y: number) => void } & Omit<LayerProps, 'selected' | 'onMove'> & { selected: boolean }) {
  const scale = roomUnit(width) * item.scale;
  const { w, h } = itemSize(item.kind, item);
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  // Where the current touch started, in page coordinates, and whether it is dragging the picked one.
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const delta = (e: GestureResponderEvent) => {
    const from = start.current ?? { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    return { dx: (e.nativeEvent.pageX - from.x) / zoom, dy: (e.nativeEvent.pageY - from.y) / zoom };
  };
  const end = () => {
    start.current = null;
    setDrag({ dx: 0, dy: 0 });
    if (dragging.current) onDragging?.(false);
    dragging.current = false;
  };
  const handlers = {
    onStartShouldSetResponder: () => true,
    // Not the one picked: give the touch up to the room's scrolling as soon as it asks.
    onResponderTerminationRequest: () => !dragging.current,
    onResponderGrant: (e: GestureResponderEvent) => {
      start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      if (selected) {
        dragging.current = true;
        onDragging?.(true);
      }
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (dragging.current) setDrag(delta(e));
    },
    onResponderRelease: (e: GestureResponderEvent) => {
      const { dx, dy } = delta(e);
      const wasDragging = dragging.current;
      end();
      const moved = Math.abs(dx * zoom) + Math.abs(dy * zoom);
      if (!wasDragging) {
        if (moved < TAP_SLOP) onSelect(item.id); // a tap picks it; a swipe was only looking around
        return;
      }
      if (moved < 3) return;
      onMove(item.id, Math.max(0.02, Math.min(0.98, item.x + dx / width)), Math.max(0.12, Math.min(1, item.y + dy / height)));
    },
    onResponderTerminate: end,
  };

  return (
    <View
      {...(decorating ? handlers : {})}
      // Out of decorating, only a bookcase's books take a tap; the rest of the room lets it through.
      pointerEvents={decorating ? 'auto' : item.kind === 'bookcase' && onBookPress ? 'box-none' : 'none'}
      accessibilityLabel={decorating ? ROOM_ITEMS[item.kind].name : undefined}
      style={{
        position: 'absolute',
        left: item.x * width - (w * scale) / 2 + drag.dx,
        top: item.y * height - h * scale + drag.dy,
        width: w * scale,
        height: h * scale,
        transform: item.flip ? [{ scaleX: -1 }] : undefined,
        // In a browser, a finger on the picked one drags it rather than scrolling the room.
        ...(decorating && selected && Platform.OS === 'web' ? ({ touchAction: 'none' } as object) : null),
      }}>
      <RoomThing kind={item.kind} design={design} scale={scale} item={item} books={books} onBookPress={decorating ? undefined : onBookPress} />
      {decorating && <View pointerEvents="none" style={[styles.outline, selected ? styles.outlineOn : null]} />}
    </View>
  );
}

const newId = () => Math.random().toString(36).slice(2, 10);

/**
 * Where a newly added item goes: wall things on the wall, floor things on the floor, alternating
 * sides of the part of the room on screen (`view`, as fractions of the room's width).
 */
export function placeNew(kind: RoomItemKind, design: Design, floorFraction: number, view = { from: 0, to: 1 }, room?: { width: number; height: number }): RoomItem {
  const n = design.roomItems.length;
  // A drink goes on a table top or desk if there's room on one, otherwise on the floor.
  if (isDrinkKind(kind)) {
    const spot = room && spotForDrink(kind, design.roomItems, itemSize, { ...room, unit: roomUnit(room.width) });
    if (spot) return { id: newId(), kind, x: spot.x, y: spot.y, scale: DRINK_SCALE };
    return { id: newId(), kind, x: view.from + (view.to - view.from) * (n % 2 === 0 ? 0.35 : 0.65), y: Math.min(0.98, floorFraction + 0.12), scale: DRINK_SCALE };
  }
  // Alternate sides, and step each new one a little further in and down, so they don't pile up on one spot.
  const step = Math.floor(n / 2) % 4;
  const side = view.from + (view.to - view.from) * (n % 2 === 0 ? 0.2 + step * 0.07 : 0.8 - step * 0.07);
  const wall = ROOM_ITEMS[kind].place === 'wall';
  return { id: newId(), kind, x: side, y: wall ? floorFraction * (0.45 + step * 0.05) : Math.min(0.98, floorFraction + 0.06 + step * 0.06), scale: 1 };
}

function Ctl({ icon, label, onPress, bg, color, disabled }: { icon: IconName; label: string; onPress: () => void; bg: string; color: string; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.ctl, { backgroundColor: bg }, disabled && { opacity: 0.35 }]} accessibilityLabel={label} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}>
      <Icon name={icon} size={22} color={color} />
    </Pressable>
  );
}

type Tab = RoomItemGroup | 'rugs' | 'curtains';
const TABS: { id: Tab; label: string }[] = [
  ...(Object.keys(ROOM_ITEM_GROUPS) as RoomItemGroup[]).map((g) => ({ id: g as Tab, label: ROOM_ITEM_GROUPS[g] })),
  { id: 'rugs', label: 'Rugs' },
  { id: 'curtains', label: 'Curtains' },
];

/** The decorating tray along the bottom of the room. */
type TrayProps = {
  design: Design;
  selected: string | null;
  onSelect: (id: string | null) => void;
  updateDesign: (change: (d: Design) => Design) => void;
  floorFraction: number;
  /** The part of the room's width on screen right now, so new things appear where you can see them. */
  visibleRange?: () => { from: number; to: number };
  /** The room's size on screen, so new drinks can be set down on a table. */
  roomSize?: { width: number; height: number };
  /** Takes back the last change; `canUndo` is false when there's nothing to take back. */
  onUndo: () => void;
  canUndo: boolean;
  onDone: () => void;
};
export function RoomDecorTray({ design, selected, onSelect, updateDesign, floorFraction, visibleRange, roomSize, onUndo, canUndo, onDone }: TrayProps) {
  const p = PALETTES[design.palette];
  const [tab, setTab] = useState<Tab>('wall');
  const { session } = useAuth();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [filling, setFilling] = useState(false);
  const { books } = useLibrary();
  const chosen = design.roomItems.find((it) => it.id === selected) ?? null;
  // Where Send back / Bring forward would put the chosen one (null: nothing it overlaps on that side).
  const room = roomSize ? { ...roomSize, unit: roomUnit(roomSize.width) } : null;
  const backZ = chosen && room ? restack(design.roomItems, chosen.id, -1, room) : null;
  const forwardZ = chosen && room ? restack(design.roomItems, chosen.id, 1, room) : null;
  const change = (fn: (it: RoomItem) => RoomItem | null) =>
    updateDesign((d) => ({ ...d, roomItems: d.roomItems.flatMap((it) => (it.id === selected ? (fn(it) ?? []) : [it])) }));
  const hideFeature = (hidden: boolean) => updateDesign((d) => ({ ...d, roomHide: { ...d.roomHide, feature: hidden } }));
  const add = (kind: RoomItemKind) => {
    const it = placeNew(kind, design, floorFraction, visibleRange?.(), roomSize);
    updateDesign((d) => ({ ...d, roomItems: [...d.roomItems, it] }));
    onSelect(it.id);
  };

  return (
    <View style={[styles.tray, { backgroundColor: shade(p.paper, -0.03), borderTopColor: p.wallTrim }]}>
      {chosen ? (
        <View style={styles.ctlRow}>
          <Text style={{ color: p.paperInk, fontWeight: '700', marginRight: 6 }}>{ROOM_ITEMS[chosen.kind].name}</Text>
          <Ctl bg={p.paper} color={p.paperInk} icon="minus" label="Smaller" onPress={() => change((it) => ({ ...it, scale: Math.max(isDrinkKind(it.kind) ? 0.3 : 0.5, +(it.scale - (isDrinkKind(it.kind) ? 0.1 : 0.15)).toFixed(2)) }))} />
          <Ctl bg={p.paper} color={p.paperInk} icon="plus" label="Bigger" onPress={() => change((it) => ({ ...it, scale: Math.min(2.2, +(it.scale + 0.15).toFixed(2)) }))} />
          <Ctl bg={p.paper} color={p.paperInk} icon="flip-horizontal" label="Flip" onPress={() => change((it) => ({ ...it, flip: !it.flip }))} />
          <Ctl bg={p.paper} color={p.paperInk} icon="arrange-send-backward" label="Send back" disabled={backZ == null} onPress={() => backZ != null && change((it) => ({ ...it, z: backZ }))} />
          <Ctl bg={p.paper} color={p.paperInk} icon="arrange-bring-forward" label="Bring forward" disabled={forwardZ == null} onPress={() => forwardZ != null && change((it) => ({ ...it, z: forwardZ }))} />
          <Ctl
            bg={p.paper}
            color={p.paperInk}
            icon="trash-can-outline"
            label="Remove"
            onPress={() => {
              // Its photo is deleted when you're done decorating, so Undo can bring the frame back whole.
              change(() => null);
              onSelect(null);
            }}
          />
          <Ctl bg={p.paper} color={p.paperInk} icon="check" label="Done with this one" onPress={() => onSelect(null)} />
        </View>
      ) : (
        <Text style={{ color: p.paperInk, opacity: 0.75, marginBottom: 6 }}>
          {tab === 'rugs' ? 'Pick a rug for the floor:' : tab === 'curtains' ? 'Hang curtains at the windows, in any fabric:' : 'Tap a thing to pick it, then drag it to move it, resize it, put it in front of or behind things, or remove it. Swipe anywhere else to look around. Or add more:'}
        </Text>
      )}
      {chosen?.kind === 'bookcase' && (
        <View style={styles.ctlRow}>
          <Pill label="Fill the shelves" icon="bookshelf" color={p.paperInk} border={p.accent} onPress={() => setFilling(true)} />
          <Text style={{ color: p.paperInk, opacity: 0.7, fontSize: 12, flexShrink: 1 }}>Covers from your read books and knick-knacks, as many as fit.</Text>
        </View>
      )}
      {chosen?.kind === 'bookcase' && (
        <RoomBookcaseEditor
          visible={filling}
          design={design}
          books={books}
          shelves={chosen.shelves ?? []}
          onChange={(shelves) => change((it) => ({ ...it, shelves }))}
          onClose={() => setFilling(false)}
        />
      )}
      {chosen?.kind === 'photo_frame' && (
        <View style={{ marginBottom: 8 }}>
          <View style={styles.ctlRow}>
            <Pill
              label={photoBusy ? 'Saving photo…' : chosen.photo ? 'Change photo' : 'Choose a photo'}
              icon="image-outline"
              color={p.paperInk}
              border={p.accent}
              onPress={async () => {
                if (photoBusy || !session) return;
                setPhotoError(null);
                setPhotoBusy(true);
                try {
                  const path = await pickRoomPhoto(session.user.id);
                  if (path) change((it) => ({ ...it, photo: path })); // the old photo goes when you're done, unless Undo brings it back
                } catch (e) {
                  setPhotoError((e as Error).message);
                } finally {
                  setPhotoBusy(false);
                }
              }}
            />
            <Pill label={chosen.landscape ? 'Stand it up' : 'Turn it sideways'} icon="phone-rotate-landscape" color={p.paperInk} border={p.wallTrim} onPress={() => change((it) => ({ ...it, landscape: !it.landscape }))} />
          </View>
          <View style={styles.ctlRow}>
            {(Object.keys(PHOTO_FRAMES) as PhotoFrameId[]).map((f) => (
              <Pill key={f} label={PHOTO_FRAMES[f]} icon={(chosen.frame ?? 'gilded') === f ? 'check-circle' : 'circle-outline'} color={p.paperInk} border={(chosen.frame ?? 'gilded') === f ? p.accent : p.wallTrim} onPress={() => change((it) => ({ ...it, frame: f }))} />
            ))}
          </View>
          {photoError && <Text style={{ color: '#b3261e', fontSize: 12 }}>{photoError}</Text>}
        </View>
      )}
      <View style={styles.ctlRow}>
        <Pill label="Done decorating" icon="check" color={p.paperInk} border={p.accent} onPress={onDone} />
        <Pill label="Undo" icon="undo" color={p.paperInk} border={p.wallTrim} onPress={onUndo} disabled={!canUndo} />
        {design.roomItems.length > 0 && (
          // Picks each thing in turn, so one hidden behind others can still be chosen.
          <Pill
            label={chosen ? 'Pick next' : 'Pick one'}
            icon="gesture-tap"
            color={p.paperInk}
            border={p.wallTrim}
            onPress={() => {
              const i = design.roomItems.findIndex((it) => it.id === selected);
              onSelect(design.roomItems[(i + 1) % design.roomItems.length].id);
            }}
          />
        )}
        <Pill label={design.roomHide.feature ? `Bring back the ${BACKDROPS[design.backdrop].toLowerCase()}` : `Remove the ${BACKDROPS[design.backdrop].toLowerCase()}`} icon={design.roomHide.feature ? 'plus' : 'close'} color={p.paperInk} border={p.wallTrim} onPress={() => hideFeature(!design.roomHide.feature)} />
      </View>
      <ScrollView horizontal contentContainerStyle={styles.tabs} showsHorizontalScrollIndicator={false}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Pressable key={t.id} onPress={() => setTab(t.id)} style={[styles.tab, { borderColor: on ? p.accent : p.wallTrim, backgroundColor: on ? p.accent : 'transparent' }]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: on ? '#fff' : p.paperInk }}>{t.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {tab === 'rugs' ? (
        <RugPicker design={design} onChange={updateDesign} ink={p.paperInk} border={p.wallTrim} accent={p.accent} />
      ) : tab === 'curtains' ? (
        <CurtainPicker design={design} onChange={updateDesign} ink={p.paperInk} border={p.wallTrim} accent={p.accent} />
      ) : (
        <ScrollView horizontal contentContainerStyle={styles.kinds} showsHorizontalScrollIndicator={false}>
          {(Object.keys(ROOM_ITEMS) as RoomItemKind[]).filter((kind) => ROOM_ITEMS[kind].group === tab).map((kind) => {
            const { w, h } = itemSize(kind);
            const fit = Math.min(52 / w, 52 / h);
            return (
              <Pressable key={kind} onPress={() => add(kind)} style={[styles.kind, { borderColor: p.wallTrim, backgroundColor: shade(p.wall, -0.1) }]} accessibilityLabel={`Add ${ROOM_ITEMS[kind].name}`}>
                <View style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
                  <RoomThing kind={kind} design={design} scale={fit} />
                </View>
                <Text style={{ fontSize: 11, color: p.ink, textAlign: 'center' }} numberOfLines={2}>{ROOM_ITEMS[kind].name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

function Pill({ label, icon, color, border, onPress, disabled }: { label: string; icon: IconName; color: string; border: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.pill, { borderColor: border }, disabled && { opacity: 0.4 }]} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}>
      <Icon name={icon} size={14} color={color} />
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outline: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.45)', borderRadius: 4 },
  outlineOn: { borderWidth: 2, borderStyle: 'solid', borderColor: '#d8aa36' },
  tray: { borderTopWidth: 2, padding: 10 },
  ctlRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
  ctl: { padding: 8, borderRadius: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  kinds: { gap: 8 },
  tabs: { gap: 6, marginBottom: 8 },
  tab: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
  kind: { alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 6, width: 80 },
});
