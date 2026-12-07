// Keyboard and pointer input for Starlight Cartographer. Held keys give a thrust
// vector; one-shot presses (start/scan/pause/mute) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and never
// counted twice. A mouse click plots a course: clicking a body targets it, and
// clicking empty space drops a waypoint marker.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_SCAN = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter', 'Space']);
const SCAN = new Set(['KeyE']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

/** Convert a client-space pointer event to logical field coordinates. */
export function toField(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let click = null;
  let clickTaken = false;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code) || DOWN.has(event.code) || LEFT.has(event.code) || RIGHT.has(event.code)) {
      held.add(event.code);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (SCAN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SCAN;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const point = toField(event, canvas);
    click = point;
    clickTaken = false;
    actions |= ACTION_CONFIRM;
  });

  function thrust() {
    let ax = 0;
    let ay = 0;
    for (const code of held) {
      if (LEFT.has(code)) ax -= 1;
      if (RIGHT.has(code)) ax += 1;
      if (UP.has(code)) ay -= 1;
      if (DOWN.has(code)) ay += 1;
    }
    return { ax, ay };
  }

  return {
    thrust,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The latest click point, once; null after it has been taken. */
    takeClick() {
      if (click === null || clickTaken) return null;
      clickTaken = true;
      return click;
    },
  };
}
