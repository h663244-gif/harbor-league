// Harbor League entry point: fixed-step loop, staged screenshot mode behind ?shot=,
// and the interactive match. Canvas is fixed at 1280x720 and scaled by CSS to fill
// the window. Edge actions (shoot/pass) apply to the first fixed step of their
// frame only, so a single key press never fires twice.
import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { PHASE_GOAL, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const world = new World(Number.isFinite(seed) ? seed : 1);
const input = createInput(canvas);
const status = document.getElementById('status');

function announce() {
  if (!status) return;
  status.textContent = `Harbor ${world.score[0]}, Tide ${world.score[1]}, ${world.clockText()} remaining.`;
}

function screenForPhase() {
  if (world.phase === PHASE_TITLE) return 'title';
  if (world.phase === PHASE_OVER) return 'over';
  return 'play';
}

if (shotName !== null) {
  // Staged capture: one deterministic frame, drawn once the page settles.
  const staged = stageShot(shotName, world);
  drawWorld(ctx, world, staged.screen);
  announce();
} else {
  world.reset(world.seed);
  let last = performance.now();
  let accumulator = 0;
  let announced = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    const actions = input.consume();
    if (actions.confirm && (world.phase === PHASE_TITLE || world.phase === PHASE_OVER)) {
      world.start();
    }
    let firstStep = true;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (world.phase === PHASE_PLAY || world.phase === PHASE_GOAL) {
        const aim = actions.aim || input.pointer;
        world.step(STEP, {
          mx: input.mx,
          my: input.my,
          sprint: input.sprint,
          shoot: firstStep && actions.shoot,
          pass: firstStep && actions.pass,
        }, aim);
      } else {
        world.time += STEP;
      }
      firstStep = false;
    }
    drawWorld(ctx, world, screenForPhase());
    announced += elapsed;
    if (announced > 2) {
      announced = 0;
      announce();
    }
  }
  requestAnimationFrame(frame);
}

void PHASE_GOAL;
void PHASE_PLAY;
