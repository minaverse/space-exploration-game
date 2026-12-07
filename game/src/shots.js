// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot: fly toward
// the nearest uncharted site, hold still to scan it, then fly home once the
// chart is full. The frame is what a real game looks like, and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_LOST, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { PHASE_PLAY } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 12;
const END_LIMIT_SECONDS = 600;

/** Thrust toward `target` and brake into it; hold still and scan when in range.
 *  Below 45 fuel the pilot breaks off and refuels at Hearthgate first — the
 *  tank is too small to chart the whole system on one fill. */
function autopilotInput(state) {
  const ship = state.ship;
  const home = state.bodies[0];
  const homeDist = Math.hypot(home.x - ship.x, home.y - ship.y);
  if (state.charted < 6 && state.fuel < 45) {
    if (homeDist < home.radius + 34) return { ax: 0, ay: 0, scan: false };
    return flyToward(state, home.x, home.y, 200);
  }
  let target = null;
  let scanning = false;
  if (state.charted < 6) {
    let best = Infinity;
    for (const body of state.bodies) {
      if (body.kind === 'station' || body.charted) continue;
      const d = Math.hypot(body.x - ship.x, body.y - ship.y);
      if (d < best) {
        best = d;
        target = body;
      }
    }
    const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
    if (state.scan) scanning = true;
    else if (dist < 52) scanning = true;
    if (scanning) {
      // Station-keeping while the scan runs: match the body's slow drift.
      const dx = target.x - ship.x;
      const dy = target.y - ship.y;
      const wantX = dx * 2 - ship.vx;
      const wantY = dy * 2 - ship.vy;
      const len = Math.hypot(wantX, wantY);
      if (len > 25) return { ax: wantX / len, ay: wantY / len, scan: true };
      return { ax: 0, ay: 0, scan: true };
    }
  } else {
    target = state.bodies[0];
  }
  return flyToward(state, target.x, target.y, 180);
}

/** Steer toward a point at up to `speed`, braking as it gets close. */
function flyToward(state, tx, ty, speed) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wantSpeed = Math.min(speed, dist * 1.1);
  const wantX = (dx / dist) * wantSpeed - ship.vx;
  const wantY = (dy / dist) * wantSpeed - ship.vy;
  const len = Math.hypot(wantX, wantY);
  if (len < 25) return { ax: 0, ay: 0, scan: false };
  return { ax: wantX / len, ay: wantY / len, scan: false };
}

function flyFor(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.phase !== PHASE_PLAY) break;
    world.step(STEP, autopilotInput(world.state));
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { ax: 0, ay: 0, scan: false });
    return { screen: SCREEN_TITLE };
  }
  world.start();
  if (name === 'play') {
    flyFor(world, PLAY_SECONDS);
    if (world.state.phase === PHASE_PLAY) return { screen: SCREEN_PLAY };
  } else {
    flyFor(world, END_LIMIT_SECONDS);
  }
  if (world.state.phase === 'won') return { screen: SCREEN_WON };
  if (world.state.phase === 'lost') return { screen: SCREEN_LOST };
  return { screen: SCREEN_PLAY };
}
