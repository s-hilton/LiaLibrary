// Where the room's wall meets its floor, shared by the podium room and every bookcase, so the
// floor sits at the same height on screen wherever you look and the walls join up as you turn.

/** The wall and floor are drawn a little larger than the screen, centred on it. */
export const WALL_SCALE = 1.1;

/** Where the wall meets the floor in the backdrop's own coordinates, for a screen this tall. */
export function backdropFloorY(screenH: number) {
  return screenH * 0.72;
}

/** Where the wall meets the floor on screen, once the backdrop is scaled up around the centre. */
export function floorOnScreen(screenH: number) {
  return screenH / 2 + (backdropFloorY(screenH) - screenH / 2) * WALL_SCALE;
}

/**
 * The podium room is this many times as wide as it is tall, whatever the window's width, so things
 * placed in it keep their places: a narrower window (a phone, or a shrunk browser tab) shows part
 * of the room and scrolls sideways to the rest; a wider one shows all of it with wall to spare.
 */
export const ROOM_ASPECT = 1.8;

export const roomWidth = (screenH: number) => Math.round(screenH * ROOM_ASPECT);
