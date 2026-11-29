// The build toolbar and the top bar: which tool is in hand, what each tool does,
// and the challenge panel that turns free play into goals. The toolbar is drawn
// on the canvas so it shows in every screenshot exactly as the player sees it.
import { TOOLBAR, TOPBAR } from './config.js';

export const TOOLS = [
  { id: 'wood', name: 'Wood beam', key: '1', hint: 'Drag between two joints to span a beam' },
  { id: 'steel', name: 'Steel beam', key: '2', hint: 'Drag between two joints — stronger, heavier' },
  { id: 'rope', name: 'Rope', key: '3', hint: 'Drag between two joints — stretchy, light' },
  { id: 'weight', name: 'Drop weight', key: '4', hint: 'Click to drop a heavy iron ball' },
  { id: 'ball', name: 'Wrecking ball', key: '5', hint: 'Drag the ball, let go to swing it' },
  { id: 'wind', name: 'Wind gust', key: '6', hint: 'Click to blow a gust across the scene' },
  { id: 'erase', name: 'Erase', key: '7', hint: 'Click a beam or joint to remove it' },
];

export const TOOL_BUTTONS = TOOLS.map((tool, i) => ({
  ...tool,
  x: TOOLBAR.x + 12,
  y: TOOLBAR.y + 52 + i * 62,
  width: TOOLBAR.width - 24,
  height: 54,
}));

export const TOP_BUTTONS = [
  { id: 'pause', label: 'Pause', x: 880, y: 12, width: 92, height: 40 },
  { id: 'wind', label: 'Wind', x: 980, y: 12, width: 80, height: 40 },
  { id: 'clear', label: 'Clear', x: 1068, y: 12, width: 80, height: 40 },
  { id: 'reset', label: 'Reset', x: 1156, y: 12, width: 80, height: 40 },
];

export function createToolbar() {
  return {
    activeTool: 'wood',
    hover: null,
    // A beam being dragged: {ax, ay, bx, by} in canvas coordinates.
    dragBeam: null,
    // The ball being dragged by the player.
    draggingBall: false,
    message: '',
    messageTime: 0,
  };
}

export function toolAt(toolbar, x, y) {
  for (const button of TOOL_BUTTONS) {
    if (x >= button.x && x <= button.x + button.width && y >= button.y && y <= button.y + button.height) return button;
  }
  return null;
}

export function topButtonAt(x, y) {
  for (const button of TOP_BUTTONS) {
    if (x >= button.x && x <= button.x + button.width && y >= button.y && y <= button.y + button.height) return button;
  }
  return null;
}

export function inToolbar(x, y) {
  return x >= TOOLBAR.x && x <= TOOLBAR.x + TOOLBAR.width && y >= TOOLBAR.y && y <= TOOLBAR.y + TOOLBAR.height;
}

export function inTopbar(x, y) {
  return x >= TOPBAR.x && x <= TOPBAR.x + TOPBAR.width && y <= TOPBAR.height;
}

export function setMessage(toolbar, text) {
  toolbar.message = text;
  toolbar.messageTime = 3;
}
