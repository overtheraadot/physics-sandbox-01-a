// The simulation: verlet particles joined by distance constraints (beams), heavy
// free balls (weights and the wrecking ball), a chain, wind, and breakable joints.
// One fixed step, deterministic for a given seed and input.
import { BALL, CHAIN_LINKS, DAMPING, GRAVITY, GROUND_Y, ITERATIONS, MATERIALS, PLAY, STEP, WEIGHT, WIND } from './config.js';

let nextId = 1;

export function createParticle(x, y, mass, fixed = false) {
  return {
    id: nextId,
    x,
    y,
    px: x,
    py: y,
    mass,
    invMass: fixed ? 0 : 1 / mass,
    fixed,
    radius: 4,
  };
}

export function createBeam(a, b, material) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rest = Math.hypot(dx, dy);
  return {
    id: nextId,
    a,
    b,
    rest,
    material,
    strain: 0,
    broken: false,
    // A beam remembers its rest shape so the renderer can draw it straight even
    // while its endpoints wobble a little.
    angle: Math.atan2(dy, dx),
  };
}

export function createWeight(x, y) {
  const p = createParticle(x, y, WEIGHT.mass);
  p.radius = WEIGHT.radius;
  p.kind = 'weight';
  return p;
}

export function createBall(x, y) {
  const p = createParticle(x, y, BALL.mass);
  p.radius = BALL.radius;
  p.kind = 'ball';
  return p;
}

/** A fresh empty simulation state. */
export function createPhysics() {
  return {
    particles: [],
    beams: [],
    weights: [],
    balls: [],
    // The wrecking ball hangs from a pivot by a chain of small links.
    chain: null,
    debris: [],
    windTime: 0,
    windDir: 1,
    time: 0,
    breaks: 0,
    maxStrain: 0,
  };
}

/** Hang the wrecking ball from a pivot at the top of the play area. */
export function attachWreckingBall(state, pivotX, pivotY) {
  const pivot = createParticle(pivotX, pivotY, 1, true);
  pivot.kind = 'pivot';
  const ball = createBall(pivotX + 260, pivotY + 300);
  const links = [pivot];
  let prev = pivot;
  for (let i = 1; i <= CHAIN_LINKS; i += 1) {
    const t = i / (CHAIN_LINKS + 1);
    const link = createParticle(
      pivot.x + (ball.x - pivot.x) * t,
      pivot.y + (ball.y - pivot.y) * t,
      0.6,
    );
    link.kind = 'link';
    link.radius = 3;
    links.push(link);
    state.beams.push(createBeam(prev, link, 'chain'));
    prev = link;
  }
  state.beams.push(createBeam(prev, ball, 'chain'));
  state.particles.push(...links, ball);
  state.balls.push(ball);
  state.chain = { pivot, ball, links };
  return state.chain;
}

/**
 * Move the whole wrecking-ball chain: the pivot, every link laid evenly along the
 * line to the ball, and the ball itself with a per-step velocity (vx, vy). The
 * chain beams' rest lengths are recomputed from the new layout.
 */
export function repositionChain(state, pivotX, pivotY, ballX, ballY, vx = 0, vy = 0) {
  const chain = state.chain;
  if (!chain) return;
  chain.pivot.x = pivotX;
  chain.pivot.y = pivotY;
  chain.pivot.px = pivotX;
  chain.pivot.py = pivotY;
  const n = chain.links.length - 1;
  for (let i = 1; i <= n; i += 1) {
    const t = i / (n + 1);
    const link = chain.links[i];
    link.x = pivotX + (ballX - pivotX) * t;
    link.y = pivotY + (ballY - pivotY) * t;
    link.px = link.x;
    link.py = link.y;
  }
  chain.ball.x = ballX;
  chain.ball.y = ballY;
  chain.ball.px = ballX - vx;
  chain.ball.py = ballY - vy;
  for (const beam of state.beams) {
    if (beam.material !== 'chain') continue;
    beam.rest = Math.hypot(beam.b.x - beam.a.x, beam.b.y - beam.a.y);
  }
}

/** Remove every beam touching a particle, and the particle itself. */
export function removeParticle(state, particle) {
  state.beams = state.beams.filter((beam) => beam.a !== particle && beam.b !== particle);
  state.particles = state.particles.filter((p) => p !== particle);
  state.weights = state.weights.filter((p) => p !== particle);
  state.balls = state.balls.filter((p) => p !== particle);
}

function integrate(state, dt) {
  const gx = 0;
  const gy = GRAVITY;
  for (const p of state.particles) {
    if (p.fixed) continue;
    const vx = (p.x - p.px) * DAMPING;
    const vy = (p.y - p.py) * DAMPING;
    p.px = p.x;
    p.py = p.y;
    let ax = gx;
    let ay = gy;
    if (state.windTime > 0) ax += state.windDir * WIND.force * p.invMass * 8;
    p.x += vx + ax * dt * dt;
    p.y += vy + ay * dt * dt;
  }
}

/** Push a free circle out of the ground and the play-area walls. */
function collideBounds(p) {
  if (p.y + p.radius > GROUND_Y) {
    p.y = GROUND_Y - p.radius;
  }
  if (p.x - p.radius < PLAY.x) p.x = PLAY.x + p.radius;
  if (p.x + p.radius > PLAY.x + PLAY.width) p.x = PLAY.x + PLAY.width - p.radius;
  if (p.y - p.radius < PLAY.y) p.y = PLAY.y + p.radius;
}

/** Push a free ball out of a beam segment, shoving the beam's ends apart. */
function collideBallBeam(ball, beam) {
  const ax = beam.a.x;
  const ay = beam.a.y;
  const bx = beam.b.x;
  const by = beam.b.y;
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return;
  let t = ((ball.x - ax) * dx + (ball.y - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  const ox = ball.x - cx;
  const oy = ball.y - cy;
  const dist = Math.hypot(ox, oy);
  const minDist = ball.radius + 2;
  if (dist >= minDist || dist === 0) return;
  const push = (minDist - dist) / dist;
  const px = ox * push;
  const py = oy * push;
  // The ball is heavy: it moves a little, the beam takes most of the shove.
  ball.x += px * 0.35;
  ball.y += py * 0.35;
  const wa = 1 - t;
  const wb = t;
  const total = beam.a.invMass * wa + beam.b.invMass * wb;
  if (total === 0) return;
  beam.a.x -= (px * 0.65 * wa * beam.a.invMass) / total;
  beam.a.y -= (py * 0.65 * wa * beam.a.invMass) / total;
  beam.b.x -= (px * 0.65 * wb * beam.b.invMass) / total;
  beam.b.y -= (py * 0.65 * wb * beam.b.invMass) / total;
}

function solveConstraints(state) {
  for (const beam of state.beams) {
    if (beam.broken) continue;
    const a = beam.a;
    const b = beam.b;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const diff = (dist - beam.rest) / dist;
    const mat = MATERIALS[beam.material];
    const stiffness = mat.stiffness;
    const total = a.invMass + b.invMass;
    if (total === 0) continue;
    const correction = diff * stiffness;
    const ax = (dx * correction * a.invMass) / total;
    const ay = (dy * correction * a.invMass) / total;
    const bx = (dx * correction * b.invMass) / total;
    const by = (dy * correction * b.invMass) / total;
    a.x += ax;
    a.y += ay;
    b.x -= bx;
    b.y -= by;
  }
  // Balls rest on beams and on the ground; beams rest on nothing but their joints.
  // A ball never collides with a beam it is tied to (its own chain).
  for (const ball of [...state.weights, ...state.balls]) {
    collideBounds(ball);
    for (const beam of state.beams) {
      if (!beam.broken && beam.a !== ball && beam.b !== ball) collideBallBeam(ball, beam);
    }
  }
  for (const p of state.particles) {
    if (p.kind === 'weight' || p.kind === 'ball' || p.kind === 'link') continue;
    if (p.y > GROUND_Y) p.y = GROUND_Y;
    if (p.x < PLAY.x) p.x = PLAY.x;
    if (p.x > PLAY.x + PLAY.width) p.x = PLAY.x + PLAY.width;
  }
}

/** Measure strain, snap beams past their breaking point, spawn debris. */
function breakBeams(state, rng) {
  for (const beam of state.beams) {
    if (beam.broken) continue;
    const dist = Math.hypot(beam.b.x - beam.a.x, beam.b.y - beam.a.y);
    const strain = Math.abs(dist - beam.rest) / beam.rest;
    beam.strain = strain;
    if (strain > state.maxStrain) state.maxStrain = strain;
    const mat = MATERIALS[beam.material];
    if (strain > mat.breakStrain) {
      beam.broken = true;
      state.breaks += 1;
      const mx = (beam.a.x + beam.b.x) / 2;
      const my = (beam.a.y + beam.b.y) / 2;
      for (let i = 0; i < 6; i += 1) {
        state.debris.push({
          x: mx,
          y: my,
          vx: rng.range(-140, 140),
          vy: rng.range(-220, -20),
          life: rng.range(0.4, 0.9),
          maxLife: 0.9,
          size: rng.range(2, 5),
          color: mat.color,
        });
      }
    }
  }
  state.beams = state.beams.filter((beam) => !beam.broken);
}

function stepDebris(state, dt) {
  for (const d of state.debris) {
    d.life -= dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += GRAVITY * 0.6 * dt;
    if (d.y > GROUND_Y - 2) {
      d.y = GROUND_Y - 2;
      d.vy *= -0.3;
      d.vx *= 0.7;
    }
  }
  state.debris = state.debris.filter((d) => d.life > 0);
}

/** Advance the world one fixed step. */
export function stepPhysics(state, rng, dt = STEP) {
  integrate(state, dt);
  for (let i = 0; i < ITERATIONS; i += 1) solveConstraints(state);
  breakBeams(state, rng);
  stepDebris(state, dt);
  if (state.windTime > 0) state.windTime -= dt;
  state.time += dt;
}

/** Start a gust of wind in a direction (-1 left, 1 right). */
export function gust(state, dir) {
  state.windDir = dir;
  state.windTime = WIND.seconds;
}

/** Total weight currently resting on beams, for the load readout. */
export function loadOnStructure(state) {
  let load = 0;
  for (const w of state.weights) {
    if (w.y < GROUND_Y - w.radius - 2) load += w.mass;
  }
  return load;
}
