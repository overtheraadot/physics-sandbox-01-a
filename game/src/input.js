// Mouse and keyboard: toolbar clicks, beam dragging with snap-to-joint, weight
// drops, dragging the wrecking ball, and the keyboard shortcuts. The canvas is
// scaled to the window, so every pointer position is mapped back to game space.
import { GRID, PLAY, VIEW } from './config.js';
import { inToolbar, inTopbar, toolAt, topButtonAt } from './toolbar.js';
import { addBeam, addJoint, jointNear } from './structures.js';
import { SNAP_RADIUS } from './config.js';

export const ACTION_PAUSE = 1;
export const ACTION_WIND = 2;
export const ACTION_CLEAR = 4;
export const ACTION_RESET = 8;

export function createInput(canvas, world, toolbar) {
  const rect = () => canvas.getBoundingClientRect();
  const toGame = (clientX, clientY) => {
    const r = rect();
    return {
      x: ((clientX - r.left) / r.width) * VIEW.width,
      y: ((clientY - r.top) / r.height) * VIEW.height,
    };
  };

  let mouse = { x: 0, y: 0, down: false };
  let actions = 0;
  let dragStart = null;

  function snapPoint(x, y) {
    const joint = jointNear(world.state, x, y, SNAP_RADIUS);
    if (joint) return { x: joint.x, y: joint.y, joint };
    const cx = Math.max(PLAY.x + 4, Math.min(PLAY.x + PLAY.width - 4, x));
    const cy = Math.max(PLAY.y + 4, Math.min(GROUND_Y, y));
    return { x: Math.round(cx / GRID) * GRID, y: Math.round(cy / GRID) * GRID, joint: null };
  }

  function onDown(event) {
    const pos = toGame(event.clientX, event.clientY);
    mouse = { ...pos, down: true };
    if (inTopbar(pos.x, pos.y)) {
      const button = topButtonAt(pos.x, pos.y);
      if (button) {
        if (button.id === 'pause') actions |= ACTION_PAUSE;
        if (button.id === 'wind') actions |= ACTION_WIND;
        if (button.id === 'clear') actions |= ACTION_CLEAR;
        if (button.id === 'reset') actions |= ACTION_RESET;
      }
      return;
    }
    if (inToolbar(pos.x, pos.y)) {
      const tool = toolAt(toolbar, pos.x, pos.y);
      if (tool) {
        toolbar.activeTool = tool.id;
        toolbar.message = tool.hint;
        toolbar.messageTime = 4;
      }
      return;
    }
    if (pos.x < PLAY.x || pos.y < PLAY.y) return;
    const tool = toolbar.activeTool;
    if (tool === 'wood' || tool === 'steel' || tool === 'rope') {
      const snapped = snapPoint(pos.x, pos.y);
      dragStart = { x: snapped.x, y: snapped.y, joint: snapped.joint };
      toolbar.dragBeam = { ax: snapped.x, ay: snapped.y, bx: snapped.x, by: snapped.y };
    } else if (tool === 'weight') {
      world.dropWeightAt(pos.x, pos.y);
    } else if (tool === 'ball') {
      const ball = world.state.chain?.ball;
      if (ball && Math.hypot(ball.x - pos.x, ball.y - pos.y) < ball.radius + 30) {
        toolbar.draggingBall = true;
      }
    } else if (tool === 'wind') {
      world.gust(pos.x > PLAY.x + PLAY.width / 2 ? -1 : 1);
    } else if (tool === 'erase') {
      world.eraseAt(pos.x, pos.y);
    }
  }

  function onMove(event) {
    const pos = toGame(event.clientX, event.clientY);
    mouse = { ...pos, down: mouse.down };
    if (toolbar.draggingBall) {
      const ball = world.state.chain.ball;
      ball.x = pos.x;
      ball.y = pos.y;
      ball.px = pos.x;
      ball.py = pos.y;
      return;
    }
    if (dragStart && toolbar.dragBeam) {
      const snapped = snapPoint(pos.x, pos.y);
      toolbar.dragBeam.bx = snapped.x;
      toolbar.dragBeam.by = snapped.y;
    }
  }

  function onUp(event) {
    const pos = toGame(event.clientX, event.clientY);
    mouse = { ...pos, down: false };
    if (toolbar.draggingBall) {
      toolbar.draggingBall = false;
      return;
    }
    if (dragStart && toolbar.dragBeam) {
      const snapped = snapPoint(pos.x, pos.y);
      const a = dragStart.joint ?? addJoint(world.state, dragStart.x, dragStart.y, dragStart.y >= 730);
      const b = snapped.joint ?? addJoint(world.state, snapped.x, snapped.y, snapped.y >= 730);
      const beam = addBeam(world.state, a, b, toolbar.activeTool);
      if (beam) world.onBeamBuilt();
      toolbar.dragBeam = null;
      dragStart = null;
    }
  }

  function onKey(event) {
    const key = event.key.toLowerCase();
    if (key === ' ') {
      actions |= ACTION_PAUSE;
      event.preventDefault();
    } else if (key === 'w') actions |= ACTION_WIND;
    else if (key === 'c') actions |= ACTION_CLEAR;
    else if (key === 'r') actions |= ACTION_RESET;
    else {
      const tool = ['wood', 'steel', 'rope', 'weight', 'ball', 'wind', 'erase'].find(
        (id, i) => String(i + 1) === key,
      );
      if (tool) {
        toolbar.activeTool = tool;
        toolbar.message = '';
      }
    }
  }

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('keydown', onKey);

  return {
    mouse: () => mouse,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
