// The screenshot scenes behind ?shot=cover|standing|wreck|build. Each one builds a
// real structure with the same helpers the player uses, then plays the real physics
// forward for a fixed number of steps, so the frame is what a short game really
// looks like and the same seed always gives the same frame. The toolbar and the
// top bar are drawn in every scene, exactly as the player sees them.
import { STEP } from './config.js';
import { repositionChain, stepPhysics } from './physics.js';
import { GAP, addBeam, addJoint, buildBridge, buildTower, buildTruss, dropWeight } from './structures.js';

/** Step the world forward `seconds` of simulation. */
function play(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepPhysics(world.state, world.random);
}

/**
 * A tower with no diagonal bracing: verticals and horizontals only, so it racks
 * and topples under a falling weight instead of standing like a truss.
 */
function buildRicketyTower(state, x, levels, material = 'wood', cell = 56) {
  const joints = [];
  for (let row = 0; row <= levels; row += 1) {
    joints[row] = [];
    joints[row][0] = addJoint(state, x - 44, 736 - row * cell, row === 0);
    joints[row][1] = addJoint(state, x + 44, 736 - row * cell, row === 0);
    addBeam(state, joints[row][0], joints[row][1], material);
    if (row > 0) {
      addBeam(state, joints[row - 1][0], joints[row][0], material);
      addBeam(state, joints[row - 1][1], joints[row][1], material);
    }
  }
  return joints;
}

/**
 * Stage the named scene on a fresh world. Returns nothing; the caller paints the
 * world twice and sets window.__shotReady.
 */
export function stageShot(name, world, toolbar) {
  const { state } = world;
  if (name === 'standing') {
    // A bridge across the gap, holding a weight: beams glowing amber under load.
    toolbar.activeTool = 'weight';
    buildBridge(state, 'steel');
    buildTruss(state, 240, 736, 2, 1, 'wood');
    const w = dropWeight(state, (GAP.x1 + GAP.x2) / 2, GAP.top - 260);
    w.y = GAP.top - 60;
    w.py = GAP.top - 60;
    play(world, 2.2);
    world.score = 0;
    world.hint = '';
    return;
  }
  if (name === 'wreck') {
    // A tower, and the wrecking ball swung into its top corner mid-impact.
    toolbar.activeTool = 'ball';
    buildTower(state, 860, 5, 'wood');
    buildTruss(state, 300, 736, 2, 1, 'wood');
    repositionChain(state, 700, 74, 790, 490, 5, 2);
    play(world, 0.35);
    world.score = 0;
    world.hint = '';
    return;
  }
  if (name === 'build') {
    // Build mode: a half-finished truss with the ghost of the next beam mid-drag.
    toolbar.activeTool = 'wood';
    buildTruss(state, 300, 736, 3, 1, 'wood');
    const top = state.particles.filter((p) => p.kind === 'joint' && p.y < 700);
    const a = top[top.length - 1];
    if (a) {
      toolbar.dragBeam = { ax: a.x, ay: a.y, bx: a.x + 90, by: a.y - 60 };
    }
    toolbar.message = 'Drag between two joints to span a beam';
    toolbar.messageTime = 10;
    world.hint = '';
    world.score = 0;
    return;
  }
  // cover: an unbraced tower taking two falling weights, racking and toppling.
  toolbar.activeTool = 'weight';
  buildRicketyTower(state, 700, 5, 'wood');
  buildBridge(state, 'wood');
  dropWeight(state, 700, 150);
  dropWeight(state, 745, 80);
  play(world, 1.8);
  world.score = 0;
  world.hint = '';
}
