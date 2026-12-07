// Starlight Cartographer — the world: one survey ship, seven bodies on slow
// orbits around a sun, and the rules that make a route a decision. Fuel drains
// only while thrusting; the clock always ticks; a scan takes time and only works
// up close; Hearthgate refuels you; chart every planet and the anomaly, then
// come home before the fuel or the clock runs out.
import {
  BODIES, CHARTABLE, FIELD, FUEL_DRAIN, FUEL_MAX, REFUEL_RATE,
  SCAN_RANGE, SCAN_SECONDS, SHIP, TIME_LIMIT, TOTAL_RESOURCE,
} from './config.js';
import { createRandom, range } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_WON = 'won';
export const PHASE_LOST = 'lost';

/** Log lines the panel keeps; the oldest scrolls away. */
export const LOG_KEEP = 7;

/** A thrust burst is a short-lived particle the renderer draws as flame. */
function makeParticles() {
  return [];
}

/**
 * Fresh state for a new run. Bodies start on their configured orbits; the ship
 * sits docked beside Hearthgate with a full tank and the whole clock ahead.
 */
export function createWorld(seed = 1) {
  const random = createRandom(seed);
  const stars = [];
  for (let i = 0; i < 190; i += 1) {
    stars.push({
      x: range(random, 0, FIELD.width),
      y: range(random, 0, FIELD.height),
      r: range(random, 0.5, 1.8),
      tw: range(random, 0, Math.PI * 2),
      warm: random() < 0.25,
    });
  }
  const state = {
    seed,
    stars,
    phase: PHASE_TITLE,
    time: 0,
    timeLeft: TIME_LIMIT,
    fuel: FUEL_MAX,
    cargo: 0,
    charted: 0,
    scan: null,
    banner: null,
    bannerTime: 0,
    targetId: null,
    waypoint: null,
    thrusting: false,
    thrustAngle: 0,
    particles: makeParticles(),
    log: [],
    ship: { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2 },
    bodies: BODIES.map((b) => ({
      ...b,
      x: FIELD.cx + Math.cos(b.angle) * b.orbit,
      y: FIELD.cy + Math.sin(b.angle) * b.orbit,
      charted: false,
      pulse: range(random, 0, Math.PI * 2),
    })),
  };
  placeShipAtStation(state);
  return {
    state,
    reset,
    start,
    step,
  };

  function placeShipAtStation(worldState) {
    const home = worldState.bodies[0];
    worldState.ship.x = home.x + home.radius + 26;
    worldState.ship.y = home.y;
    worldState.ship.vx = 0;
    worldState.ship.vy = 0;
    worldState.ship.angle = 0;
  }

  function reset() {
    const fresh = createWorld(seed);
    Object.keys(state).forEach((key) => delete state[key]);
    Object.assign(state, fresh.state);
    placeShipAtStation(state);
  }

  function start() {
    if (state.phase !== PHASE_TITLE) return;
    state.phase = PHASE_PLAY;
    addLog('Survey launched. Chart all 6 sites, then return to Hearthgate.');
    state.banner = { title: 'SURVEY LAUNCHED', sub: 'Chart 6 sites — then come home' };
    state.bannerTime = 3;
  }

  function addLog(text) {
    state.log.push(text);
    if (state.log.length > LOG_KEEP) state.log.shift();
  }

  function homeBody() {
    return state.bodies[0];
  }

  function nearestBodyInRange() {
    let best = null;
    let bestDist = Infinity;
    for (const body of state.bodies) {
      const d = Math.hypot(body.x - state.ship.x, body.y - state.ship.y);
      if (d < bestDist) {
        bestDist = d;
        best = body;
      }
    }
    return bestDist <= SCAN_RANGE ? { body: best, dist: bestDist } : null;
  }

  function beginScan(body) {
    state.scan = { bodyId: body.id, left: SCAN_SECONDS, total: SCAN_SECONDS };
    addLog(`Scanning ${body.name}…`);
  }

  function finishScan(body) {
    body.charted = true;
    state.charted += 1;
    state.cargo += body.amount;
    state.scan = null;
    const found = `${body.name} charted — ${body.resource} +${body.amount}`;
    addLog(found);
    state.banner = { title: `${body.name.toUpperCase()} CHARTED`, sub: `${body.resource} +${body.amount}  ·  ${body.blurb}` };
    state.bannerTime = 3.5;
    state.lastFind = { kind: 'charted', bodyId: body.id };
    if (state.charted === CHARTABLE.length) {
      addLog('Chart complete! Return to Hearthgate Station to finish the survey.');
      state.banner = { title: 'CHART COMPLETE', sub: 'Return to Hearthgate Station — dock to finish' };
      state.bannerTime = 4;
    }
  }

  function dockCheck() {
    const home = homeBody();
    const d = Math.hypot(home.x - state.ship.x, home.y - state.ship.y);
    return d <= home.radius + 34;
  }

  function win() {
    state.phase = PHASE_WON;
    state.banner = null;
    state.lastFind = { kind: 'won' };
    addLog(`Survey complete — ${state.cargo} units brought home.`);
  }

  function lose(reason) {
    state.phase = PHASE_LOST;
    state.loseReason = reason;
    state.banner = null;
    state.lastFind = { kind: 'lost' };
    addLog(reason === 'fuel' ? 'Fuel exhausted — the ship drifts, dark.' : 'The mission clock ran out.');
  }

  /**
   * One fixed step. `input` carries the thrust vector (-1..1 on each axis),
   * whether the player asked to scan, and the plotted target's id.
   * Returns nothing; the renderer reads `state` and `state.lastFind` for sounds.
   */
  function step(dt, input) {
    state.lastFind = null;
    if (state.phase === PHASE_TITLE) {
      driftBodies(dt);
      return;
    }
    if (state.phase !== PHASE_PLAY) return;

    state.time += dt;
    state.timeLeft = Math.max(0, TIME_LIMIT - state.time);
    if (state.bannerTime > 0) state.bannerTime -= dt;
    if (state.bannerTime <= 0) state.banner = null;

    driftBodies(dt);

    const ship = state.ship;
    const ax = input.ax || 0;
    const ay = input.ay || 0;
    const thrusting = (ax !== 0 || ay !== 0) && state.fuel > 0;
    state.thrusting = thrusting;
    if (thrusting) {
      const len = Math.hypot(ax, ay) || 1;
      const nx = ax / len;
      const ny = ay / len;
      ship.vx += nx * SHIP.accel * dt;
      ship.vy += ny * SHIP.accel * dt;
      ship.angle = Math.atan2(ny, nx);
      state.thrustAngle = ship.angle;
      state.fuel = Math.max(0, state.fuel - FUEL_DRAIN * dt);
      spawnFlame(nx, ny);
    }
    const damp = Math.exp(-SHIP.damping * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The map has edges: bounce softly off them instead of leaving the system.
    if (ship.x < 16) { ship.x = 16; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - 16) { ship.x = FIELD.width - 16; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 16) { ship.y = 16; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - 16) { ship.y = FIELD.height - 16; ship.vy = -Math.abs(ship.vy) * 0.5; }

    updateParticles(dt);

    // Docked at home: refuel, and win once the chart is full.
    if (dockCheck()) {
      if (state.fuel < FUEL_MAX) state.fuel = Math.min(FUEL_MAX, state.fuel + REFUEL_RATE * dt);
      if (state.charted === CHARTABLE.length) {
        win();
        return;
      }
    }

    // Scanning: only up close, only an uncharted body, and it takes its time.
    if (input.scan) {
      const near = nearestBodyInRange();
      if (near && near.body.kind !== 'station' && !near.body.charted && !state.scan) {
        beginScan(near.body);
      }
    }
    if (state.scan) {
      const body = state.bodies.find((b) => b.id === state.scan.bodyId);
      const d = Math.hypot(body.x - ship.x, body.y - ship.y);
      if (d > SCAN_RANGE + 30) {
        state.scan = null;
        addLog(`Scan of ${body.name} lost — drifted out of range.`);
      } else {
        state.scan.left -= dt;
        if (state.scan.left <= 0) finishScan(body);
      }
    }

    if (state.fuel <= 0 && !dockCheck()) {
      lose('fuel');
      return;
    }
    if (state.timeLeft <= 0) {
      lose('time');
    }
  }

  function driftBodies(dt) {
    for (const body of state.bodies) {
      body.angle += body.speed * dt;
      body.x = FIELD.cx + Math.cos(body.angle) * body.orbit;
      body.y = FIELD.cy + Math.sin(body.angle) * body.orbit;
      body.pulse += dt * 2;
    }
  }

  function spawnFlame(nx, ny) {
    const ship = state.ship;
    const bx = ship.x - Math.cos(ship.angle) * 14;
    const by = ship.y - Math.sin(ship.angle) * 14;
    for (let i = 0; i < 2; i += 1) {
      state.particles.push({
        x: bx + (Math.random() - 0.5) * 6,
        y: by + (Math.random() - 0.5) * 6,
        vx: -nx * 90 + (Math.random() - 0.5) * 40,
        vy: -ny * 90 + (Math.random() - 0.5) * 40,
        life: 0.35,
        max: 0.35,
        size: 3 + Math.random() * 3,
      });
    }
    if (state.particles.length > 120) state.particles.splice(0, state.particles.length - 120);
  }

  function updateParticles(dt) {
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
  }
}

export { TOTAL_RESOURCE };
