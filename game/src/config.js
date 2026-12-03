// config.js — every tuning number, colour and car spec for Harbor Loop GP in one place.
// The playfield is a fixed 1280x720 logical area holding the whole circuit, so a single
// screenshot shows the full track shape; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const RACE = {
  laps: 3,
  fieldSize: 6,
  countdownSeconds: 3.6,
  trackWidth: 88,
  checkpointFractions: [0.25, 0.5, 0.75],
};

/** Pixels per second to the km/h figure on the speed readout. */
export const SPEED_TO_KMH = 0.58;

/** The three cars the player can pick on the title screen: they genuinely drive differently. */
export const PLAYER_CARS = [
  {
    id: 'dart',
    name: 'DART',
    blurb: 'Balanced club racer',
    topSpeed: 332,
    accel: 238,
    brake: 340,
    grip: 7.2,
    turnRate: 3.1,
    color: '#ffd23f',
    dark: '#8a6d00',
    shape: 'wedge',
  },
  {
    id: 'gecko',
    name: 'GECKO',
    blurb: 'Featherweight, sticks like glue',
    topSpeed: 308,
    accel: 262,
    brake: 380,
    grip: 9.4,
    turnRate: 3.5,
    color: '#3ddc84',
    dark: '#14663c',
    shape: 'buggy',
  },
  {
    id: 'mule',
    name: 'MULE',
    blurb: 'Heavy muscle, slides for days',
    topSpeed: 356,
    accel: 216,
    brake: 300,
    grip: 5.4,
    turnRate: 2.7,
    color: '#ff6b4a',
    dark: '#8c2f1a',
    shape: 'muscle',
  },
];

/** The five rivals: distinct silhouettes, colours and pace so the field stays readable. */
export const RIVAL_CARS = [
  { name: 'VESK', color: '#4fc3f7', dark: '#175a7a', shape: 'wedge', pace: 0.965 },
  { name: 'ORO', color: '#f2c94c', dark: '#7a5c00', shape: 'buggy', pace: 0.945 },
  { name: 'PELL', color: '#c792ff', dark: '#5b2a8c', shape: 'muscle', pace: 0.93 },
  { name: 'JUNIPER', color: '#7fe0c3', dark: '#1d6b52', shape: 'wedge', pace: 0.915 },
  { name: 'BRAM', color: '#f5f5f5', dark: '#5a5a5a', shape: 'buggy', pace: 0.9 },
];

export const PALETTE = {
  grass: '#2e7d4f',
  grassDark: '#276b43',
  water: '#1b6f8f',
  sand: '#d9b878',
  asphalt: '#3c414d',
  asphaltEdge: '#2c2f38',
  kerbRed: '#d64541',
  kerbWhite: '#f4f1ea',
  line: '#e8e6df',
  panel: 'rgba(10, 18, 24, 0.82)',
  panelEdge: '#ffd23f',
  text: '#f4f1ea',
  muted: '#a8b8b0',
  accent: '#ffd23f',
  smoke: 'rgba(220,220,220,0.5)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'harbor-loop-gp.best';
