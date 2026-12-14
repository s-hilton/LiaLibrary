import { useEffect, useState } from 'react';
import { PanResponder, type GestureResponderEvent, type PanResponderGestureState } from 'react-native';

export type DragCallbacks = {
  /** Picked up, this far into the thing being dragged. */
  onStart: (grabX: number, grabY: number) => void;
  /** Moved: how far since it was picked up, and when (the event's own time). */
  onMove: (g: PanResponderGestureState, time: number) => void;
  /** Let go (`drop`), or the drag was taken away by the system. */
  onEnd: (drop: boolean) => void;
};

/** The drag itself, made once per hook: it keeps the latest callbacks in its own closure, outside React's render. */
function createDrag() {
  let latest: DragCallbacks | null = null;
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e: GestureResponderEvent) => latest?.onStart(e.nativeEvent.locationX, e.nativeEvent.locationY),
    onPanResponderMove: (e: GestureResponderEvent, g: PanResponderGestureState) => latest?.onMove(g, e.nativeEvent.timestamp),
    onPanResponderRelease: () => latest?.onEnd(true),
    onPanResponderTerminate: () => latest?.onEnd(false),
    onPanResponderTerminationRequest: () => false,
  });
  return {
    handlers: responder.panHandlers,
    setCallbacks: (next: DragCallbacks) => {
      latest = next;
    },
  };
}

/** A press-and-drag on a View: spread the returned `handlers` on it. Always uses the latest callbacks. */
export function useDragHandlers({ onStart, onMove, onEnd }: DragCallbacks) {
  const [drag] = useState(createDrag);
  useEffect(() => {
    drag.setCallbacks({ onStart, onMove, onEnd });
  }, [drag, onStart, onMove, onEnd]);
  return { handlers: drag.handlers };
}
