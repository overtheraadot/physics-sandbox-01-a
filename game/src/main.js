// Boot and the one loop: the world is built, input is read every frame, the physics
// advances in fixed 1/60 s steps, challenges tick, and the renderer paints it.
// ?seed=N fixes the random pattern. ?shot=cover|standing|wreck|build (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, GROUND_Y, PLAY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  attachWreckingBall,
  createPhysics,
  gust as physicsGust,
  removeParticle,
  stepPhysics,
} from './physics.js';
import { buildBridge, buildTruss, createChallenges, dropWeight, updateChallenges } from './structures.js';
import { ACTION_CLEAR, ACTION_PAUSE, ACTION_RESET, ACTION_WIND, createInput } from './input.js';
import { createToolbar, setMessage } from './toolbar.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRandom(seed);

/** A fresh world: physics, challenges, score, and the helpers input calls. */
export function createWorld(random) {
  const state = createPhysics();
  const challenges = createChallenges();
  attachWreckingBall(state, PLAY.x + 120, PLAY.y + 10);
  const world = {
    state,
    challenges,
    score: 0,
    best: 0,
    celebrate: 0,
    celebrateText: '',
    ballHit: false,
    hint: 'Build a bridge across the gap — drag between two joints. Press 4 to drop a weight.',
    random,
    dropWeightAt(x, y) {
      dropWeight(state, x, y);
    },
    gust(dir) {
      physicsGust(state, dir);
    },
    eraseAt(x, y) {
      let bestBeam = null;
      let bestDist = 18;
      for (const beam of state.beams) {
        const ax = beam.a.x;
        const ay = beam.a.y;
        const bx = beam.b.x;
        const by = beam.b.y;
        const dx = bx - ax;
        const dy = by - ay;
        const lenSq = dx * dx + dy * dy || 1;
        let t = ((x - ax) * dx + (y - ay) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
        if (d < bestDist) {
          bestDist = d;
          bestBeam = beam;
        }
      }
      if (bestBeam) {
        state.beams = state.beams.filter((b) => b !== bestBeam);
        return bestBeam;
      }
      for (const p of [...state.particles]) {
        if (p.kind === 'joint' && !p.fixed && Math.hypot(p.x - x, p.y - y) < 14) {
          removeParticle(state, p);
          return p;
        }
      }
      return null;
    },
    onBeamBuilt() {
      world.hint = '';
    },
    clear() {
      for (const p of [...state.particles]) {
        if (p.kind === 'joint' && !p.fixed) removeParticle(state, p);
      }
      for (const w of [...state.weights]) removeParticle(state, w);
      state.debris = [];
      state.breaks = 0;
    },
    reset() {
      world.clear();
      world.score = 0;
      for (const c of challenges) {
        c.progress = 0;
        c.done = false;
        c.passed = false;
      }
      world.hint = 'Build a bridge across the gap — drag between two joints. Press 4 to drop a weight.';
    },
  };
  return world;
}

const world = createWorld(rng);
const toolbar = createToolbar();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, toolbar);
  let painted = 0;
  function paint() {
    renderer.draw(world, toolbar, world.challenges, world.score, world.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  void scene;
}

function runGame() {
  const input = createInput(canvas, world, toolbar);
  let paused = false;
  let best = readBest();
  world.best = best;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Playing.');
    }
    if (actions & ACTION_WIND) {
      world.gust(world.state.windDir > 0 ? -1 : 1);
      announce('Wind gust!');
    }
    if (actions & ACTION_CLEAR) {
      world.clear();
      setMessage(toolbar, 'Cleared. Build something new!');
    }
    if (actions & ACTION_RESET) {
      world.reset();
      setMessage(toolbar, 'Fresh site. The gap is waiting.');
    }
  }

  function step() {
    stepPhysics(world.state, rng);
    // Did the wrecking ball just smash into a structure?
    const ball = world.state.chain?.ball;
    if (ball && !world.ballHit) {
      for (const beam of world.state.beams) {
        if (beam.material === 'rope' || beam.material === 'chain') continue;
        const d = Math.hypot(ball.x - (beam.a.x + beam.b.x) / 2, ball.y - (beam.a.y + beam.b.y) / 2);
        if (d < 90) {
          world.ballHit = true;
          break;
        }
      }
    }
    const passed = updateChallenges(world.challenges, world.state, world);
    for (const id of passed) {
      world.score += 100;
      world.celebrate = 3;
      world.celebrateText = `CHALLENGE PASSED!  +100`;
      announce(`Challenge passed: ${id}. Score ${world.score}.`);
    }
    if (world.score > best) {
      best = world.score;
      world.best = best;
      saveBest(best);
    }
    if (world.celebrate > 0) world.celebrate -= STEP;
    if (toolbar.messageTime > 0) toolbar.messageTime -= STEP;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (!paused) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, toolbar, world.challenges, world.score, best, paused);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused) {
      paused = true;
      announce('Paused.');
    }
  });

  // A starter truss so a first-time player sees what a structure looks like.
  buildTruss(world.state, 240, GROUND_Y, 2, 2, 'wood');
  buildBridge(world.state, 'wood');
  announce('Truss and Tower. Build with the toolbar, test with weights and the wrecking ball.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
