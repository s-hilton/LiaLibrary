// A picture of a room for previews and pickers. The room is always drawn at full size, the way it
// is laid out on a phone, then scaled to fit, so its window, fireplace and furniture keep their
// proportions and detail however small the picture is.
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import type { Design } from '@/lib/design';

import { Backdrop } from './Backdrop';
import { FilmGrain } from './materials';
import { RoomLife } from './RoomLife';

export const ROOM = { width: 600, height: 560, floor: 420 };

/** The part of the room to show, in room units. */
export type Crop = { x: number; y: number; w: number; h: number };
/** The whole room, from just above the window to the front of the rug. */
export const WHOLE_ROOM: Crop = { x: 0, y: 40, w: 600, h: 480 };

type Props = {
  design: Design;
  width: number;
  crop?: Crop;
  /** Draw the fire, flames and sky as one still frame instead of moving. */
  still?: boolean;
  /** Anything else standing in the room, positioned in room units. */
  children?: ReactNode;
};

export function RoomPicture({ design, width, crop = WHOLE_ROOM, still, children }: Props) {
  const k = width / crop.w;
  return (
    <View style={{ width, height: crop.h * k, overflow: 'hidden' }} pointerEvents="none">
      <View style={{ width: ROOM.width, height: ROOM.height, transform: [{ scale: k }], transformOrigin: 'top left', left: -crop.x * k, top: -crop.y * k }}>
        <Backdrop design={design} width={ROOM.width} height={ROOM.height} floorY={ROOM.floor} live part="back" />
        <RoomLife design={design} width={ROOM.width} height={ROOM.height} floorY={ROOM.floor} still={still} />
        <Backdrop design={design} width={ROOM.width} height={ROOM.height} floorY={ROOM.floor} live part="front" />
        {children}
      </View>
      <FilmGrain opacity={0.05} />
    </View>
  );
}

/** The whole room as it is now, sized to its container. Used by Customize. */
export function RoomPreview({ design }: { design: Design }) {
  const [width, setWidth] = useState(0);
  return (
    <View onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))} style={{ borderRadius: 10, overflow: 'hidden' }}>
      {width > 0 && <RoomPicture design={design} width={width} />}
    </View>
  );
}
