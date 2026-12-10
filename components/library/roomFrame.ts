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
