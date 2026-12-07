// Starlight Cartographer — everything the player sees, painted on one canvas:
// the sun and its orbits, canvas-drawn planets that read as places, the survey
// ship with its thrust flame, the plotted course, and the whole interface —
// fuel, clock, cargo, chart tally and the discovery log — in the fiction's voice.
import { FIELD, FONT, PALETTE, SCAN_RANGE, TIME_LIMIT } from './config.js';
import { PHASE_LOST, PHASE_PLAY, PHASE_TITLE, PHASE_WON } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WON = 'won';
export const SCREEN_LOST = 'lost';
export const SCREEN_PAUSED = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawStars(ctx, state) {
  const t = state.time;
  for (const s of state.stars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx) {
  const g = ctx.createRadialGradient(FIELD.cx, FIELD.cy, 8, FIELD.cx, FIELD.cy, 120);
  g.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 166, 66, 0.45)');
  g.addColorStop(1, 'rgba(255, 166, 66, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(FIELD.cx, FIELD.cy, 120, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(FIELD.cx - 10, FIELD.cy - 10, 4, FIELD.cx, FIELD.cy, 46);
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(0.6, '#ffc46b');
  core.addColorStop(1, '#ff8c42');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(FIELD.cx, FIELD.cy, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('MERIDIAN SUN', FIELD.cx, FIELD.cy + 66);
}

function drawPlanet(ctx, body) {
  const { x, y, radius: r, colour } = body;
  // Orbit ring.
  ctx.strokeStyle = 'rgba(147, 161, 200, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(FIELD.cx, FIELD.cy, body.orbit, 0, Math.PI * 2);
  ctx.stroke();

  if (body.kind === 'station') {
    drawStation(ctx, body);
    return;
  }
  if (body.kind === 'anomaly') {
    const pulse = 1 + 0.18 * Math.sin(body.pulse * 2);
    const g = ctx.createRadialGradient(x, y, 2, x, y, r * 3.2);
    g.addColorStop(0, 'rgba(199, 125, 255, 0.75)');
    g.addColorStop(1, 'rgba(199, 125, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(body.pulse * 0.4);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Frostfall's rings.
  if (body.id === 'frostfall') {
    ctx.strokeStyle = 'rgba(202, 240, 248, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.8, r * 0.5, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.15, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, colour);
  g.addColorStop(1, '#0a0f22');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks that make each world a place: bands, seas, craters.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffffff';
  if (body.id === 'aurelia') {
    for (let i = -1; i <= 1; i += 1) ctx.fillRect(x - r, y + i * r * 0.55 - 2, r * 2, 4);
  } else if (body.id === 'cinder') {
    ctx.fillStyle = '#5c2e1e';
    for (const [cx, cy, cr] of [[-6, -4, 4], [7, 5, 5], [2, -9, 3]]) {
      ctx.beginPath();
      ctx.arc(x + cx, y + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (body.id === 'tidewater') {
    ctx.fillStyle = '#1d6fa8';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.3, r * 0.9, r * 0.45, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.id === 'kestrel') {
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.2, y - r * 0.1, r * 0.7, r * 0.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.id === 'frostfall') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.8, r * 0.3, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // Charted worlds wear a gold ring.
  if (body.charted) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStation(ctx, body) {
  const { x, y, radius: r } = body;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + 0.4;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
  }
  // Docking halo.
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r + 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawBodyLabels(ctx, state) {
  ctx.textAlign = 'center';
  for (const body of state.bodies) {
    const labelY = body.y + body.radius + 18;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = body.charted ? PALETTE.gold : PALETTE.text;
    ctx.fillText(body.name.toUpperCase(), body.x, labelY);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    if (body.kind === 'station') {
      ctx.fillText('REFUEL · DOCK TO FINISH', body.x, labelY + 15);
    } else if (body.charted) {
      ctx.fillText(`✓ ${body.resource} +${body.amount}`, body.x, labelY + 15);
    } else {
      ctx.fillText('UNCHARTED', body.x, labelY + 15);
    }
  }
}

function drawCourse(ctx, state) {
  const target = state.bodies.find((b) => b.id === state.targetId);
  const dest = target ? { x: target.x, y: target.y } : state.waypoint;
  if (!dest) return;
  ctx.save();
  ctx.strokeStyle = target ? 'rgba(94, 234, 212, 0.8)' : 'rgba(147, 161, 200, 0.6)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  ctx.lineTo(dest.x, dest.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = target ? PALETTE.teal : PALETTE.muted;
  ctx.beginPath();
  ctx.arc(dest.x, dest.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (target) {
    const d = Math.hypot(dest.x - state.ship.x, dest.y - state.ship.y);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = PALETTE.teal;
    ctx.textAlign = 'left';
    ctx.fillText(`PLOTTED: ${target.name.toUpperCase()} · ${Math.round(d)} km`, 16, 108);
  }
}

function drawShip(ctx, state) {
  const ship = state.ship;
  // Scan range ring when something is near enough to scan.
  ctx.save();
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, SCAN_RANGE, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Thrust flame particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.life > p.max * 0.5 ? '#ffd166' : '#ff7a3c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The ship: a slim survey dart with a gold spine and a lit cockpit.
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#eaf0ff';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-2, -2.5);
  ctx.lineTo(-2, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5eead4';
  ctx.beginPath();
  ctx.arc(4, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  if (state.thrusting) {
    ctx.fillStyle = '#ffb454';
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-22 - Math.random() * 8, 0);
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Scan progress arc over the ship.
  if (state.scan) {
    const frac = 1 - state.scan.left / state.scan.total;
    ctx.strokeStyle = PALETTE.teal;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 24, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = PALETTE.teal;
    ctx.textAlign = 'center';
    ctx.fillText('SCANNING…', ship.x, ship.y - 32);
  }
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(10, 15, 34, 0.82)';
  roundRect(ctx, 0, 0, FIELD.width, 64, 0);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(FIELD.width, 64);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText('✦ STARLIGHT CARTOGRAPHER', 16, 26);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Survey vessel MERIDIAN · chart 6 sites, then come home', 16, 46);

  // Cargo.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(`${state.cargo}`, 560, 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText('RESOURCE UNITS', 560, 48);

  // Chart tally.
  ctx.fillStyle = state.charted === 6 ? PALETTE.gold : PALETTE.text;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(`${state.charted} / 6`, 700, 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText('SITES CHARTED', 700, 48);

  // Fuel bar.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText('FUEL', 800, 20);
  const fuelFrac = state.fuel / 120;
  ctx.fillStyle = '#1c2748';
  roundRect(ctx, 800, 26, 150, 12, 6);
  ctx.fill();
  ctx.fillStyle = fuelFrac < 0.25 ? PALETTE.danger : PALETTE.fuel;
  if (fuelFrac > 0) {
    roundRect(ctx, 800, 26, 150 * fuelFrac, 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText(`${Math.ceil(state.fuel)}`, 956, 37);

  // Clock.
  ctx.textAlign = 'right';
  ctx.fillStyle = state.timeLeft < 60 ? PALETTE.danger : PALETTE.text;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(fmtClock(state.timeLeft), 1264, 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText('MISSION CLOCK', 1264, 48);

  // Discovery log, right side.
  const lx = 1010;
  const ly = 84;
  ctx.fillStyle = 'rgba(10, 15, 34, 0.78)';
  roundRect(ctx, lx, ly, 254, 150, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('▸ SURVEY LOG', lx + 12, ly + 20);
  ctx.font = `12px ${FONT}`;
  const lines = state.log.length === 0 ? ['No discoveries yet.', 'Fly close to a world', 'and press E to scan it.'] : state.log.slice(-5);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 && state.log.length > 0 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(`· ${line}`, lx + 12, ly + 42 + i * 19, 230);
  });

  // Bottom hints.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(234, 240, 255, 0.75)';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('WASD / arrows — thrust    ·    click a world to plot a course    ·    E — scan when close    ·    P — pause    ·    M — sound', FIELD.width / 2, FIELD.height - 14);

  // Discovery banner.
  if (state.banner && state.bannerTime > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerTime);
    ctx.fillStyle = 'rgba(10, 15, 34, 0.85)';
    const bw = 620;
    roundRect(ctx, (FIELD.width - bw) / 2, 84, bw, 64, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText(state.banner.title, FIELD.width / 2, 110);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(state.banner.sub, FIELD.width / 2, 133);
    ctx.globalAlpha = 1;
  }
}

function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.58)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText(title, FIELD.width / 2, 222);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, FIELD.width / 2, 272 + i * 30);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('Click or press Enter to continue', FIELD.width / 2, 272 + lines.length * 30 + 26);
}

/** Paint one frame of `state` on `ctx` (already scaled to the logical field). */
export function draw(ctx, state, screen) {
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, PALETTE.backdrop);
  bg.addColorStop(1, PALETTE.deep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawStars(ctx, state);
  drawSun(ctx);
  for (const body of state.bodies) drawPlanet(ctx, body);
  drawBodyLabels(ctx, state);
  drawCourse(ctx, state);
  drawShip(ctx, state);
  if (screen === SCREEN_TITLE || state.phase === PHASE_TITLE) {
    drawHud(ctx, state);
    drawOverlay(ctx, 'STARLIGHT CARTOGRAPHER', [
      'Pilot the survey vessel Meridian across a living star system.',
      'Thrust with WASD or arrows — drift is real, fuel is not free.',
      'Click a world to plot a course. Fly close and press E to scan it.',
      'Chart all 6 sites — Aurelia to the Whisper — then dock at Hearthgate',
      'before the fuel or the mission clock runs out.',
    ], PALETTE.gold);
    return;
  }
  drawHud(ctx, state);
  if (screen === SCREEN_WON || state.phase === PHASE_WON) {
    drawOverlay(ctx, 'SURVEY COMPLETE', [
      `All 6 sites charted. ${state.cargo} resource units brought home to Hearthgate.`,
      `Finished with ${Math.ceil(state.fuel)} fuel and ${fmtClock(state.timeLeft)} on the clock.`,
      'The Meridian system is on the charts now — because you flew it.',
    ], PALETTE.gold);
  } else if (screen === SCREEN_LOST || state.phase === PHASE_LOST) {
    drawOverlay(ctx, state.loseReason === 'fuel' ? 'STRANDED' : 'TIME UP', [
      state.loseReason === 'fuel'
        ? 'The tanks ran dry far from home. The ship drifts, dark, among the stars.'
        : 'The mission clock ran out with the chart still unfinished.',
      `${state.charted} of 6 sites charted · ${state.cargo} resource units gathered.`,
      'The Meridian system is still out there. Fly it again.',
    ], PALETTE.danger);
  } else if (screen === SCREEN_PAUSED) {
    drawOverlay(ctx, 'PAUSED', ['The Meridian system waits for you.', 'Press P or click to keep flying.'], PALETTE.text);
  }
}
