// Harbor League: tuning and layout constants for a rainy 4-a-side dockside match.
export const VIEW = { width: 1280, height: 720 };

// The pitch sits below the dockside backdrop band; goals open on the left and right.
export const PITCH = { x: 60, y: 132, width: 1160, height: 556 };
export const GOAL = { depth: 26, mouth: 170 };
export const STEP = 1 / 60;
export const MATCH_SECONDS = 120;

export const BALL = {
  radius: 11,
  // A wet ball skids: very little rolling resistance, and almost no bounce.
  // Friction is per fixed step, so 0.9962 keeps a hard shot sliding the length
  // of the pitch while a soft pass still dies near its target.
  friction: 0.9962,
  bounce: 0.32,
  maxSpeed: 980,
  dribbleGap: 26,
  stealRadius: 30,
  kickPower: 760,
  passPower: 470,
};

export const PLAYER = {
  radius: 17,
  speed: 250,
  keeperSpeed: 215,
  sprint: 1.25,
  tackleCooldown: 0.55,
  switchCooldown: 0.35,
};

export const TEAMS = [
  {
    key: 'harbor',
    name: 'HARBOR',
    short: 'HAR',
    primary: '#f5c518',
    secondary: '#15181d',
    trim: '#ffffff',
    stripe: true,
  },
  {
    key: 'tide',
    name: 'TIDE',
    short: 'TID',
    primary: '#1d3f8f',
    secondary: '#f2f5fa',
    trim: '#9fc2ff',
    stripe: false,
  },
];

// Fixed kickoff shapes: [x fraction across the pitch, y fraction down it], keeper first.
export const FORMATIONS = [
  [
    [0.1, 0.5],
    [0.3, 0.28],
    [0.3, 0.72],
    [0.46, 0.5],
  ],
  [
    [0.9, 0.5],
    [0.7, 0.28],
    [0.7, 0.72],
    [0.54, 0.5],
  ],
];

export const RAIN = { drops: 170, fallSpeed: 620, slant: 0.22 };
export const PUDDLES = [
  { x: 0.22, y: 0.3, rx: 90, ry: 16 },
  { x: 0.55, y: 0.68, rx: 120, ry: 19 },
  { x: 0.78, y: 0.24, rx: 80, ry: 14 },
  { x: 0.42, y: 0.82, rx: 70, ry: 13 },
];
