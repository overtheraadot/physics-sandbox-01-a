// Truss & Tower: a 2D physics sandbox. Build beam-and-joint structures, then test them
// with falling weights, a wrecking ball and gusts of wind. One canvas, one fixed-step
// verlet simulation, no libraries and no network requests.
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 800 };

// The play area starts right of the toolbar and below the top bar.
export const TOOLBAR = { x: 0, y: 64, width: 176, height: 736 };
export const TOPBAR = { x: 0, y: 0, width: 1280, height: 64 };
export const PLAY = { x: 176, y: 64, width: 1104, height: 736 };
export const GROUND_Y = 736;
export const GRID = 20;

export const GRAVITY = 1500;
export const DAMPING = 0.999;
export const ITERATIONS = 10;

// Materials: how stiff a beam is, how much strain it survives, how heavy it is.
export const MATERIALS = {
  wood: {
    name: 'Wood beam',
    key: '1',
    width: 7,
    stiffness: 0.9,
    breakStrain: 0.16,
    density: 1.0,
    color: '#b07a3f',
    dark: '#7d5426',
    light: '#d9a05e',
  },
  steel: {
    name: 'Steel beam',
    key: '2',
    width: 5,
    stiffness: 1.0,
    breakStrain: 0.07,
    density: 1.6,
    color: '#8d99a8',
    dark: '#5d6774',
    light: '#c3ccd8',
  },
  rope: {
    name: 'Rope',
    key: '3',
    width: 3,
    stiffness: 0.6,
    breakStrain: 0.35,
    density: 0.25,
    color: '#c9b083',
    dark: '#8f7a52',
    light: '#e6d6ae',
  },
  // The wrecking ball's chain: near-rigid links that never snap under the ball.
  chain: {
    name: 'Chain',
    key: '',
    width: 3,
    stiffness: 1.0,
    breakStrain: 0.9,
    density: 0.4,
    color: '#c9b083',
    dark: '#8f7a52',
    light: '#e6d6ae',
  },
};

export const WEIGHT = { radius: 22, mass: 26, color: '#3a3f47' };
export const BALL = { radius: 30, mass: 60 };
export const CHAIN_LINKS = 9;
export const WIND = { force: 900, seconds: 1.6 };

export const SNAP_RADIUS = 26;
export const BEST_KEY = 'truss-tower-best';
