// Starlight Cartographer — every tuning number, colour and world fact in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, cx: 640, cy: 360 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Mission clock: seconds to chart the system and get home. */
export const TIME_LIMIT = 180;
export const FUEL_MAX = 120;
/** Fuel burned per second while any thruster is firing. */
export const FUEL_DRAIN = 7;
/** Fuel regained per second while docked at Hearthgate Station. */
export const REFUEL_RATE = 30;
/** How close the ship must be to a body (centre to centre) to scan it. */
export const SCAN_RANGE = 78;
/** Seconds a scan takes once it starts. */
export const SCAN_SECONDS = 2.2;

export const SHIP = {
  accel: 260,
  maxSpeed: 190,
  /** Velocity kept each second without thrust: drift you can see, but it settles. */
  damping: 0.55,
  radius: 11,
};

export const PALETTE = {
  backdrop: '#070b1a',
  deep: '#0d1530',
  panel: '#121b36',
  panelEdge: '#2b3a6b',
  text: '#eaf0ff',
  muted: '#93a1c8',
  gold: '#ffd166',
  teal: '#5eead4',
  coral: '#ff7a6b',
  violet: '#c77dff',
  fuel: '#ffb454',
  danger: '#ff5d5d',
  ok: '#7ee787',
};

/** One font stack for every label, so the fiction stays in one voice. */
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/**
 * The bodies of the Meridian system, in orbit order. The further out a body sits,
 * the richer its find — so the route out is a real decision against fuel and time.
 * `orbit` is its distance from the sun, `angle` its starting position on the orbit,
 * `speed` how fast it travels around the sun (radians per second).
 */
export const BODIES = [
  {
    id: 'hearthgate', name: 'Hearthgate Station', kind: 'station',
    orbit: 105, angle: 0.6, speed: 0.045, radius: 17, colour: '#ffd166',
    resource: 'Home base', amount: 0,
    blurb: 'Your dock. Refuel here — and come home once the chart is full.',
  },
  {
    id: 'aurelia', name: 'Aurelia', kind: 'planet',
    orbit: 148, angle: 2.4, speed: 0.038, radius: 17, colour: '#e07a5f',
    resource: 'Solar Glass', amount: 12,
    blurb: 'Glass dunes fused by the sun. The survey drones love this stuff.',
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'planet',
    orbit: 188, angle: 4.2, speed: 0.032, radius: 19, colour: '#b08968',
    resource: 'Iron Ore', amount: 10,
    blurb: 'A rust-red rock, pitted with old impacts. Good honest ore.',
  },
  {
    id: 'tidewater', name: 'Tidewater', kind: 'planet',
    orbit: 228, angle: 1.1, speed: 0.027, radius: 21, colour: '#4cc9f0',
    resource: 'Water Ice', amount: 15,
    blurb: 'An ocean world under a cracked shell. Ice worth more than gold out here.',
  },
  {
    id: 'kestrel', name: 'Kestrel', kind: 'planet',
    orbit: 266, angle: 3.4, speed: 0.022, radius: 23, colour: '#80b918',
    resource: 'Biosamples', amount: 20,
    blurb: 'Green shallows, drifting spores. Something here is alive.',
  },
  {
    id: 'frostfall', name: 'Frostfall', kind: 'planet',
    orbit: 302, angle: 5.3, speed: 0.018, radius: 21, colour: '#caf0f8',
    resource: 'Helium-3', amount: 30,
    blurb: 'Pale rings, frozen methane. The prize the whole mission is about.',
  },
  {
    id: 'whisper', name: 'The Whisper', kind: 'anomaly',
    orbit: 332, angle: 0.2, speed: 0.012, radius: 13, colour: '#c77dff',
    resource: 'Data Core', amount: 40,
    blurb: 'A signal with no sender, repeating your own ship name. Chart it last — or first, if you dare.',
  },
];

/** Bodies worth charting: every planet plus the anomaly. Hearthgate is home, not a find. */
export const CHARTABLE = BODIES.filter((b) => b.kind !== 'station');

/** Total resource on the chart, for the win screen's tally. */
export const TOTAL_RESOURCE = CHARTABLE.reduce((sum, b) => sum + b.amount, 0);
