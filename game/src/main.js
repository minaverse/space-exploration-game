// Starlight Cartographer — boot and the game loop. A fixed-step simulation
// (60 updates a second) drives the world; the renderer paints the logical
// 1280x720 field scaled to the window. `?shot=start|play|end&seed=1` stages a
// deterministic screenshot scene instead of waiting for a player.
import { FIELD, STEP } from './config.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { draw, SCREEN_LOST, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';
import { createWorld, PHASE_LOST, PHASE_PLAY, PHASE_TITLE, PHASE_WON } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');

const world = createWorld(seed);
const input = createInput(canvas);
const sound = createSound();

let screen = SCREEN_TITLE;
let paused = false;
let scanQueued = false;
let lastTime = 0;
let accumulator = 0;

/** The deterministic screenshot scenes: stage the world, then draw one frame. */
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
}

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
}
window.addEventListener('resize', resize);
resize();

/** Sounds for the discoveries the last step reported. */
function playFindSounds() {
  const found = world.state.lastFind;
  if (!found) return;
  if (found.kind === 'charted') sound.charted();
  else if (found.kind === 'won') sound.win();
  else if (found.kind === 'lost') sound.lose();
}

/** A click in play: target a body (and scan if close), or drop a waypoint. */
function handleClick(point) {
  if (!point) return;
  const state = world.state;
  let hit = null;
  let hitDist = Infinity;
  for (const body of state.bodies) {
    const d = Math.hypot(body.x - point.x, body.y - point.y);
    if (d < body.radius + 16 && d < hitDist) {
      hitDist = d;
      hit = body;
    }
  }
  if (hit) {
    state.targetId = hit.id;
    state.waypoint = null;
    const d = Math.hypot(hit.x - state.ship.x, hit.y - state.ship.y);
    if (d <= 78) scanQueued = true;
    sound.click();
  } else {
    state.targetId = null;
    state.waypoint = { x: point.x, y: point.y };
  }
}

function confirmPressed() {
  sound.unlock();
  if (screen === SCREEN_TITLE) {
    world.start();
    screen = SCREEN_PLAY;
  } else if (screen === SCREEN_WON || screen === SCREEN_LOST) {
    world.reset();
    screen = SCREEN_TITLE;
  } else if (paused) {
    paused = false;
  }
}

function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;

  const actions = input.takeActions();
  if (actions & ACTION_MUTE) sound.toggleMute();
  if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) paused = !paused;
  if (actions & ACTION_SCAN) scanQueued = true;
  const click = input.takeClick();
  if (click) {
    if (screen === SCREEN_TITLE || screen === SCREEN_WON || screen === SCREEN_LOST) confirmPressed();
    else if (!paused) handleClick(click);
    else paused = false;
  }
  if (actions & ACTION_CONFIRM && !click) confirmPressed();

  if (!shotName && screen === SCREEN_PLAY && !paused) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const thrust = input.thrust();
      world.step(STEP, { ax: thrust.ax, ay: thrust.ay, scan: scanQueued });
      scanQueued = false;
      playFindSounds();
      if (world.state.phase === PHASE_WON) screen = SCREEN_WON;
      else if (world.state.phase === PHASE_LOST) screen = SCREEN_LOST;
    }
  } else if (!shotName && screen === SCREEN_TITLE) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      world.step(STEP, { ax: 0, ay: 0, scan: false });
    }
  }

  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  draw(ctx, world.state, paused && screen === SCREEN_PLAY ? SCREEN_PAUSED : screen);
  status.textContent = `Starlight Cartographer — ${world.state.charted} of 6 sites charted, ${world.state.cargo} resource units, fuel ${Math.ceil(world.state.fuel)}, ${Math.ceil(world.state.timeLeft)} seconds left.`;
}

window.__world = world.state;
window.__shotReady = false;
requestAnimationFrame((time) => {
  lastTime = time;
  frame(time);
  // Deterministic shots draw their staged frame at once; the play-test waits on this.
  if (shotName) window.__shotReady = true;
});
