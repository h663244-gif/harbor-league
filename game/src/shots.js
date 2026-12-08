// The screenshot scenes behind ?shot=start|play|action|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot for the human side (chase the ball, shoot in range) while the world's own
// AI drives everyone else, so the frame is what a real match looks like and the same
// seed always gives the same frame.
import { PITCH, STEP } from './config.js';
import { PHASE_GOAL, PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 34;
const ACTION_SECONDS = 58;
const END_LIMIT_SECONDS = 400;

function goalCentreY() {
  return PITCH.y + PITCH.height / 2;
}

/** Autopilot intent for the human side's active player: move plus an action. */
function pilot(world, p) {
  const ball = world.ball;
  const goalX = p.team === 0 ? PITCH.x + PITCH.width : PITCH.x;
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const dist = Math.hypot(dx, dy) || 1;
  const cy = goalCentreY();

  if (ball.owner === p) {
    const gx = goalX - p.x;
    const gy = cy - p.y;
    const gd = Math.hypot(gx, gy) || 1;
    if (gd < 200) return { mx: gx / gd, my: gy / gd, action: 'shoot' };
    return { mx: gx / gd, my: gy / gd, action: null };
  }
  return { mx: dx / dist, my: dy / dist, action: null };
}

/** One fixed step with the pilot steering the active player and the world's AI the rest. */
function pilotStep(world) {
  const input = { mx: 0, my: 0, sprint: false, shoot: false, pass: false };
  // Shots pick a spot across the mouth instead of the keeper's chest.
  const aim = { x: PITCH.x + PITCH.width, y: goalCentreY() + (world.rng() - 0.5) * 110 };
  const human = world.players[world.active];
  if (human) {
    const intent = pilot(world, human);
    // The pilot is a decent club player, not a machine: slightly heavy feet
    // and shots only from close in, so staged matches stay believable.
    input.mx = intent.mx * 0.85;
    input.my = intent.my * 0.85;
    if (intent.action === 'shoot') input.shoot = true;
  }
  world.step(STEP, input, aim);
}

function runFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.phase === PHASE_OVER) break;
    pilotStep(world);
    if (world.phase === PHASE_GOAL) {
      // Let the banner play out, then the kickoff resumes the match.
      for (let j = 0; j < Math.round(1.5 / STEP); j += 1) pilotStep(world);
    }
  }
}

/**
 * Set `world` to the named scene (start, play, action or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset(world.seed);
  if (name !== 'play' && name !== 'action' && name !== 'end') {
    world.kickoff(0);
    world.phase = PHASE_TITLE;
    world.time += START_SECONDS;
    return { screen: SCREEN_TITLE };
  }
  world.kickoff(0);
  world.phase = PHASE_PLAY;
  if (name === 'play') {
    runFor(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'action') {
    runFor(world, ACTION_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  runFor(world, END_LIMIT_SECONDS);
  // The match must be over for the end shot: the clock only ticks in play, and
  // 400 simulated seconds always exhaust it, but never leave a live frame here.
  if (world.phase !== PHASE_OVER) {
    world.clock = 0;
    world.phase = PHASE_OVER;
  }
  return { screen: SCREEN_OVER };
}
