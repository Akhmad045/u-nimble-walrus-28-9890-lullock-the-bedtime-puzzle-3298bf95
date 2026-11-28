// Keyboard and pointer input. Held keys give a turning direction for the selected ring;
// a drag turns the ring under the pointer at once; one-shot presses (start, pause) are
// queued as bit flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice.

import { HUB, RINGS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SELECT = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 };

export function createInput(canvas, toField) {
  let left = false;
  let right = false;
  let actions = 0;
  let selected = 0;
  let dragging = false;
  let dragAngle = 0;
  let dragDelta = 0;

  function fieldPoint(event) {
    return toField(event.clientX, event.clientY);
  }

  function ringAt(point) {
    const distance = Math.hypot(point.x - HUB.x, point.y - HUB.y);
    let best = 0;
    let bestGap = Infinity;
    for (let index = 0; index < RINGS.length; index += 1) {
      const gap = Math.abs(distance - RINGS[index].radius);
      if (gap < bestGap) {
        bestGap = gap;
        best = index;
      }
    }
    return best;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code in SELECT) {
      selected = SELECT[event.code];
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = fieldPoint(event);
    selected = ringAt(point);
    dragging = true;
    dragAngle = Math.atan2(point.y - HUB.y, point.x - HUB.x);
    dragDelta = 0;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const point = fieldPoint(event);
    const angle = Math.atan2(point.y - HUB.y, point.x - HUB.x);
    let delta = angle - dragAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    dragDelta += delta;
    dragAngle = angle;
  });
  function endDrag() {
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  return {
    /** Which ring the keys and the drag turn right now. */
    get selected() {
      return selected;
    },
    /** -1 for left, 1 for right, 0 for neither or both, for the selected ring. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The drag's angle since the last call, for the selected ring; 0 when not dragging. */
    takeDrag() {
      const delta = dragDelta;
      dragDelta = 0;
      return { index: selected, delta };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
