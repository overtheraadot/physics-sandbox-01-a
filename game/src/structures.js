// Building blocks: the structures a player (or a screenshot scene) can raise —
// trusses, bridges across a gap, towers — plus the hold-the-load challenges that
// give free play a goal. All construction goes through addJoint/addBeam so the
// physics and the renderer agree on what exists.
import { GRID, GROUND_Y, MATERIALS, PLAY } from './config.js';
import { createBeam, createParticle, createWeight } from './physics.js';

export const GAP = { x1: 640, x2: 980, top: 560 };
export const HEIGHT_LINE = 240;

/** Find a joint near (x, y), or null. */
export function jointNear(state, x, y, radius) {
  let best = null;
  let bestDist = radius;
  for (const p of state.particles) {
    if (p.kind === 'weight' || p.kind === 'ball' || p.kind === 'link' || p.kind === 'pivot') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** Add a joint at a grid point, reusing one already there. */
export function addJoint(state, x, y, fixed = false) {
  const gx = Math.round(x / GRID) * GRID;
  const gy = Math.round(y / GRID) * GRID;
  const existing = jointNear(state, gx, gy, 6);
  if (existing) return existing;
  const p = createParticle(gx, gy, 1, fixed);
  p.kind = 'joint';
  state.particles.push(p);
  return p;
}

/** Join two joints with a beam of the given material, or null if it already exists. */
export function addBeam(state, a, b, material) {
  if (a === b) return null;
  for (const beam of state.beams) {
    if ((beam.a === a && beam.b === b) || (beam.a === b && beam.b === a)) return null;
  }
  const beam = createBeam(a, b, material);
  state.beams.push(beam);
  return beam;
}

/** A triangular truss row: `spans` bays wide, `levels` tall, sitting on `baseY`. */
export function buildTruss(state, x, baseY, spans, levels, material, cell = 60) {
  const joints = [];
  for (let row = 0; row <= levels; row += 1) {
    joints[row] = [];
    for (let col = 0; col <= spans; col += 1) {
      const fixed = row === 0;
      joints[row][col] = addJoint(state, x + col * cell, baseY - row * cell, fixed);
    }
  }
  for (let row = 0; row <= levels; row += 1) {
    for (let col = 0; col < spans; col += 1) {
      addBeam(state, joints[row][col], joints[row][col + 1], material);
      if (row < levels) {
        addBeam(state, joints[row][col], joints[row + 1][col], material);
        addBeam(state, joints[row][col], joints[row + 1][col + 1], material);
        addBeam(state, joints[row][col + 1], joints[row + 1][col], material);
      }
    }
    if (row < levels) addBeam(state, joints[row][spans], joints[row + 1][spans], material);
  }
  return joints;
}

/** A bridge deck across the gap, with a triangular truss underneath. */
export function buildBridge(state, material = 'wood') {
  const deckY = GAP.top;
  const left = addJoint(state, GAP.x1, deckY, true);
  const right = addJoint(state, GAP.x2, deckY, true);
  const span = GAP.x2 - GAP.x1;
  const bays = 5;
  const cell = span / bays;
  const joints = [left];
  for (let i = 1; i < bays; i += 1) joints.push(addJoint(state, GAP.x1 + i * cell, deckY, false));
  joints.push(right);
  const below = [];
  for (let i = 0; i < bays; i += 1) {
    below.push(addJoint(state, GAP.x1 + (i + 0.5) * cell, deckY + 56, false));
  }
  for (let i = 0; i < bays; i += 1) {
    addBeam(state, joints[i], joints[i + 1], material);
    addBeam(state, joints[i], below[i], material);
    addBeam(state, joints[i + 1], below[i], material);
  }
  return { deck: joints, below };
}

/** A tower of stacked triangles, `levels` high, from the ground up. */
export function buildTower(state, x, levels, material = 'wood', cell = 56) {
  const joints = [];
  for (let row = 0; row <= levels; row += 1) {
    joints[row] = [];
    const half = row === 0 ? cell : cell * 0.8;
    joints[row][0] = addJoint(state, x - half, GROUND_Y - row * cell, row === 0);
    joints[row][1] = addJoint(state, x + half, GROUND_Y - row * cell, row === 0);
    if (row > 0) {
      addBeam(state, joints[row - 1][0], joints[row][0], material);
      addBeam(state, joints[row - 1][1], joints[row][1], material);
      addBeam(state, joints[row - 1][0], joints[row][1], material);
      addBeam(state, joints[row - 1][1], joints[row][0], material);
    }
  }
  addBeam(state, joints[levels][0], joints[levels][1], material);
  return joints;
}

/** Drop a weight ball above (x, y). */
export function dropWeight(state, x, y) {
  const w = createWeight(x, y);
  state.particles.push(w);
  state.weights.push(w);
  return w;
}

// ---- Challenges: goals beyond free play ---------------------------------

/** A challenge: a name, a target, and a check that runs every step. */
export function createChallenges() {
  return [
    {
      id: 'bridge',
      name: 'Bridge the Gap',
      goal: 'Build across the gap, then hold the falling weight for 5 s.',
      target: 5,
      progress: 0,
      done: false,
      passed: false,
    },
    {
      id: 'tower',
      name: 'Touch the Sky',
      goal: 'Build a tower that reaches the sky line and holds for 3 s.',
      target: 3,
      progress: 0,
      done: false,
      passed: false,
    },
    {
      id: 'wreck',
      name: 'Survive the Ball',
      goal: 'Build anything that stays standing after the wrecking ball hits it.',
      target: 1,
      progress: 0,
      done: false,
      passed: false,
    },
  ];
}

/**
 * Advance each challenge by one step. Returns the ids of challenges that just
 * passed, so the game can celebrate and score them.
 */
export function updateChallenges(challenges, state, world) {
  const passed = [];
  for (const c of challenges) {
    if (c.done) continue;
    if (c.id === 'bridge') {
      const weightOnBridge = state.weights.some(
        (w) => w.x > GAP.x1 - 10 && w.x < GAP.x2 + 10 && w.y > GAP.top - 140 && w.y < GAP.top + 30,
      );
      const deckStanding = state.beams.some(
        (b) => b.a.y <= GAP.top + 2 && b.b.y <= GAP.top + 2 && b.a.x >= GAP.x1 - 4 && b.b.x <= GAP.x2 + 4,
      );
      if (weightOnBridge && deckStanding) c.progress += 1 / 60;
      else c.progress = 0;
    } else if (c.id === 'tower') {
      const top = Math.min(...state.particles.filter((p) => p.kind === 'joint').map((p) => p.y), Infinity);
      if (top <= HEIGHT_LINE) c.progress += 1 / 60;
      else c.progress = 0;
    } else if (c.id === 'wreck') {
      if (world.ballHit && state.beams.length > 6) c.progress = 1;
    }
    if (c.progress >= c.target) {
      c.done = true;
      c.passed = true;
      passed.push(c.id);
    }
  }
  return passed;
}

/** How stressed the structure is right now, 0 (slack) to 1 (snapping). */
export function worstStrain(state) {
  let worst = 0;
  for (const beam of state.beams) {
    const mat = MATERIALS[beam.material];
    worst = Math.max(worst, beam.strain / mat.breakStrain);
  }
  return Math.min(1, worst);
}

export { PLAY };
