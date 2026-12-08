// Harbor League simulation: 4-a-side, fixed-step, seeded. The human team is index 0
// (HARBOR); team 1 (TIDE) is always AI-driven. Rain never changes the rules, but the
// wet ball does: it skids far on passes and barely bounces. Whoever carries the ball
// for HARBOR is the player under the human's control — control follows the carrier.
import { BALL, FORMATIONS, GOAL, MATCH_SECONDS, PITCH, PLAYER, STEP, TEAMS } from './config.js';
import { mulberry32, range } from './rng.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_OVER = 'over';

const GOAL_BANNER_SECONDS = 1.4;

function goalCentreY() {
  return PITCH.y + PITCH.height / 2;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function makePlayer(team, index, x, y) {
  return {
    team,
    index,
    number: index === 0 ? 1 : index + 1,
    x,
    y,
    vx: 0,
    vy: 0,
    face: team === 0 ? 1 : -1,
    keeper: index === 0,
    tackleCd: 0,
    dive: 0,
    diveT: 0,
    diveDx: 0,
    diveDy: 0,
  };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed = this.seed) {
    this.rng = mulberry32(seed);
    this.players = [];
    for (let team = 0; team < 2; team += 1) {
      for (let i = 0; i < 4; i += 1) {
        const [fx, fy] = FORMATIONS[team][i];
        this.players.push(
          makePlayer(team, i, PITCH.x + fx * PITCH.width, PITCH.y + fy * PITCH.height),
        );
      }
    }
    this.ball = { x: PITCH.x + PITCH.width / 2, y: goalCentreY(), vx: 0, vy: 0, owner: null, lastTouch: 0 };
    this.score = [0, 0];
    this.clock = MATCH_SECONDS;
    this.time = 0;
    this.phase = PHASE_TITLE;
    this.goalTimer = 0;
    this.scorer = -1;
    this.kickoffTeam = 0;
    this.active = 3;
    this.switchCd = 0;
    this.splashes = [];
    this.trail = [];
    this.shotFlash = 0;
    this.lastEvent = '';
    this.protectT = 0;
  }

  /** Place both teams for a kickoff; the kicking team's forward starts with the ball. */
  kickoff(team) {
    this.kickoffTeam = team;
    for (const p of this.players) {
      const [fx, fy] = FORMATIONS[p.team][p.index];
      p.x = PITCH.x + fx * PITCH.width;
      p.y = PITCH.y + fy * PITCH.height;
      p.vx = 0;
      p.vy = 0;
      p.face = p.team === 0 ? 1 : -1;
      p.dive = 0;
      p.diveT = 0;
      p.tackleCd = 0;
    }
    const forward = this.players.find((p) => p.team === team && p.index === 3);
    this.ball.x = PITCH.x + PITCH.width / 2;
    this.ball.y = goalCentreY();
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.owner = forward;
    this.ball.lastTouch = team;
    this.active = this.players.indexOf(forward);
    this.phase = PHASE_PLAY;
    this.goalTimer = 0;
    // Kickoff courtesy: the kicking team gets a moment to play out before a
    // challenge can come in, so a kickoff is never an instant turnover goal.
    this.protectT = 0.9;
  }

  start() {
    this.reset(this.seed);
    this.kickoff(0);
  }

  nearestToBall(team, excludeKeeperChase = false) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.team !== team) continue;
      if (excludeKeeperChase && p.keeper) continue;
      const d = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  /** AI intent for one player: desired move direction and an action, if any. */
  aiIntent(p) {
    const goalX = p.team === 0 ? PITCH.x + PITCH.width : PITCH.x;
    const ownGoalX = p.team === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const cy = goalCentreY();
    const ball = this.ball;
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    const hasBall = ball.owner === p;
    const mateHasBall = ball.owner !== null && ball.owner.team === p.team;

    if (p.keeper) {
      // Hold the mouth, shuffle with the ball, lunge when it comes in hot or close.
      const guardX = ownGoalX + (p.team === 0 ? 26 : -26);
      const tx = guardX;
      const ty = clamp(ball.y, cy - GOAL.mouth / 2 + 12, cy + GOAL.mouth / 2 - 12);
      const speed = Math.hypot(ball.vx, ball.vy);
      const closing = p.team === 0 ? ball.vx < -120 : ball.vx > 120;
      // Only dive at loose balls flying at the goal; a dribbled ball is
      // handled by positioning, and every dive leaves the mouth empty.
      if (ball.owner === null && ((speed > 430 && dist < 150) || (closing && dist < 110)) && p.diveT <= 0) {
        p.dive = 1;
        p.diveT = 0.42;
        p.diveDx = dx / dist;
        p.diveDy = dy / dist;
        return { mx: 0, my: 0, action: null };
      }
      return { mx: tx - p.x, my: ty - p.y, action: null };
    }

    if (hasBall) {
      const gx = goalX - p.x;
      const gy = cy - p.y;
      const gd = Math.hypot(gx, gy) || 1;
      if (gd < 210 && this.rng() < 0.02) {
        return { mx: gx / gd, my: gy / gd, action: 'shoot' };
      }
      // Dribble at the goal, veering away from the nearest opponent.
      let mx = gx / gd;
      let my = gy / gd;
      const foe = this.nearestToBall(1 - p.team);
      if (foe) {
        const fdx = p.x - foe.x;
        const fdy = p.y - foe.y;
        const fd = Math.hypot(fdx, fdy) || 1;
        if (fd < 90) {
          mx += (fdx / fd) * 0.7;
          my += (fdy / fd) * 0.7;
        }
      }
      const len = Math.hypot(mx, my) || 1;
      return { mx: mx / len, my: my / len, action: null };
    }

    if (mateHasBall) {
      // Make a run: push up-field into space ahead of the carrier.
      const ahead = p.team === 0 ? 1 : -1;
      const spotX = clamp(p.x + ahead * 130, PITCH.x + 40, PITCH.x + PITCH.width - 40);
      const laneY = PITCH.y + PITCH.height * (0.25 + 0.5 * ((p.index * 37) % 10) / 10);
      return { mx: spotX - p.x, my: laneY - p.y, action: null };
    }

    // Defending: the closest chases, the rest fall back toward their own half.
    const chaser = this.nearestToBall(p.team, true);
    if (chaser === p) {
      return { mx: dx / dist, my: dy / dist, action: null };
    }
    const home = FORMATIONS[p.team][p.index];
    const hx = PITCH.x + home[0] * PITCH.width + (p.team === 0 ? -40 : 40);
    const hy = PITCH.y + home[1] * PITCH.height;
    return { mx: hx - p.x, my: hy - p.y, action: null };
  }

  applyMove(p, mx, my, sprint, dt) {
    const len = Math.hypot(mx, my);
    const speed = (p.keeper ? PLAYER.keeperSpeed : PLAYER.speed) * (sprint ? PLAYER.sprint : 1);
    if (p.diveT > 0) {
      p.x += p.diveDx * 430 * dt;
      p.y += p.diveDy * 430 * dt;
      p.diveT -= dt;
      if (p.diveT <= 0) p.dive = 0;
    } else if (len > 0.01) {
      p.vx = (mx / len) * speed;
      p.vy = (my / len) * speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.face = mx >= 0 ? 1 : -1;
    } else {
      p.vx = 0;
      p.vy = 0;
    }
    p.x = clamp(p.x, PITCH.x - 6, PITCH.x + PITCH.width + 6);
    p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.height - 8);
    if (p.tackleCd > 0) p.tackleCd -= dt;
  }

  shoot(p, tx, ty, power) {
    const dx = tx - this.ball.x;
    const dy = ty - this.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    this.ball.vx = (dx / len) * power;
    this.ball.vy = (dy / len) * power;
    this.ball.owner = null;
    this.ball.lastTouch = p.team;
    this.shotFlash = 0.18;
    this.addSplash(this.ball.x, this.ball.y, 5);
  }

  pass(p) {
    // Pass to the teammate best placed up-field; lead them slightly.
    let best = null;
    let bestScore = -Infinity;
    for (const m of this.players) {
      if (m.team !== p.team || m === p) continue;
      const ahead = (m.x - p.x) * (p.team === 0 ? 1 : -1);
      const score = ahead - Math.hypot(m.x - this.ball.x, m.y - this.ball.y) * 0.4;
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    if (!best) return;
    this.shoot(p, best.x + best.vx * 0.25, best.y + best.vy * 0.25, BALL.passPower);
  }

  addSplash(x, y, n) {
    for (let i = 0; i < n; i += 1) {
      if (this.splashes.length > 70) this.splashes.shift();
      this.splashes.push({ x, y, t: 0, life: 0.4 + this.rng() * 0.25, r: range(this.rng, 3, 9) });
    }
  }

  step(dt, input, aim) {
    this.time += dt;
    if (this.shotFlash > 0) this.shotFlash -= dt;
    for (const s of this.splashes) s.t += dt;
    this.splashes = this.splashes.filter((s) => s.t < s.life);

    if (this.phase === PHASE_GOAL) {
      this.goalTimer -= dt;
      if (this.goalTimer <= 0) {
        if (this.clock <= 0) this.phase = PHASE_OVER;
        else this.kickoff(1 - this.scorer);
      }
      return;
    }
    if (this.phase !== PHASE_PLAY) return;

    this.clock -= dt;
    if (this.switchCd > 0) this.switchCd -= dt;
    if (this.protectT > 0) this.protectT -= dt;

    // Control follows the carrier: if a HARBOR player has the ball, the human
    // drives that player at once. Otherwise the nearest chaser takes over.
    if (this.ball.owner && this.ball.owner.team === 0) {
      this.active = this.players.indexOf(this.ball.owner);
    } else {
      const chaser = this.nearestToBall(0, true);
      if (chaser && chaser !== this.players[this.active] && this.switchCd <= 0) {
        this.active = this.players.indexOf(chaser);
        this.switchCd = PLAYER.switchCooldown;
      }
    }
    const human = this.players[this.active];
    const sprint = Boolean(input.sprint);

    for (const p of this.players) {
      if (p.team === 0 && p === human) {
        this.applyMove(p, input.mx, input.my, sprint, dt);
        if (this.ball.owner === p) {
          if (input.shoot && aim) this.shoot(p, aim.x, aim.y, BALL.kickPower);
          else if (input.pass) this.pass(p);
        }
      } else {
        const intent = this.aiIntent(p);
        this.applyMove(p, intent.mx, intent.my, false, dt);
        if (this.ball.owner === p && intent.action === 'shoot') {
          this.shoot(p, p.team === 0 ? PITCH.x + PITCH.width : PITCH.x, goalCentreY() + (this.rng() - 0.5) * 90, BALL.kickPower * 0.92);
        } else if (this.ball.owner === p && this.rng() < 0.006) {
          this.pass(p);
        }
      }
    }

    // Ball: dribble with its owner, otherwise roll, skid and bounce.
    const ball = this.ball;
    if (ball.owner) {
      const o = ball.owner;
      ball.x = o.x + o.face * BALL.dribbleGap;
      ball.y = o.y + 14;
      ball.vx = 0;
      ball.vy = 0;
      // Tackles: a nearby opponent with a fresh challenge wins it. No
      // challenges during kickoff protection.
      for (const p of this.players) {
        if (p.team === o.team || p.tackleCd > 0 || this.protectT > 0) continue;
        if (Math.hypot(p.x - ball.x, p.y - ball.y) < BALL.stealRadius) {
          ball.owner = p;
          p.tackleCd = PLAYER.tackleCooldown;
          o.tackleCd = PLAYER.tackleCooldown;
          this.lastEvent = 'tackle';
          break;
        }
      }
    } else {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.vx *= BALL.friction;
      ball.vy *= BALL.friction;
      if (Math.hypot(ball.vx, ball.vy) < 14) {
        ball.vx = 0;
        ball.vy = 0;
      }
      // Blocks: a fast ball striking a player deflects off them (keepers diving
      // across the mouth are the last line, not a turnstile). The deflection
      // costs the blocker a short challenge pause so rebounds stay loose.
      const ballSpeed = Math.hypot(ball.vx, ball.vy);
      if (ballSpeed > 300) {
        for (const p of this.players) {
          if (p.tackleCd > 0) continue;
          const pdx = ball.x - p.x;
          const pdy = ball.y - p.y;
          const pd = Math.hypot(pdx, pdy);
          // Keepers smother a wider window across the mouth.
          const blockRadius = p.keeper ? 30 : PLAYER.radius + BALL.radius - 4;
          if (pd < blockRadius && pd > 0.01) {
            const nx = pdx / pd;
            const ny = pdy / pd;
            const dot = ball.vx * nx + ball.vy * ny;
            if (dot < 0) {
              ball.vx = (ball.vx - 2 * dot * nx) * 0.55;
              ball.vy = (ball.vy - 2 * dot * ny) * 0.55;
              ball.lastTouch = p.team;
              p.tackleCd = 0.4;
              this.addSplash(ball.x, ball.y, 3);
              break;
            }
          }
        }
      }
      // Pick-up: a slow ball near a player is controlled.
      for (const p of this.players) {
        if (p.tackleCd > 0) continue;
        if (Math.hypot(p.x - ball.x, p.y - ball.y) < BALL.stealRadius - 6 && Math.hypot(ball.vx, ball.vy) < 420) {
          ball.owner = p;
          ball.lastTouch = p.team;
          break;
        }
      }
      // Wet bounce off the touchlines; the goal mouths stay open.
      const cy = goalCentreY();
      const inMouth = Math.abs(ball.y - cy) < GOAL.mouth / 2 - BALL.radius;
      if (ball.y < PITCH.y + BALL.radius) {
        ball.y = PITCH.y + BALL.radius;
        ball.vy = Math.abs(ball.vy) * BALL.bounce;
        this.addSplash(ball.x, ball.y, 2);
      }
      if (ball.y > PITCH.y + PITCH.height - BALL.radius) {
        ball.y = PITCH.y + PITCH.height - BALL.radius;
        ball.vy = -Math.abs(ball.vy) * BALL.bounce;
        this.addSplash(ball.x, ball.y, 2);
      }
      if (!inMouth) {
        if (ball.x < PITCH.x + BALL.radius) {
          ball.x = PITCH.x + BALL.radius;
          ball.vx = Math.abs(ball.vx) * BALL.bounce;
        }
        if (ball.x > PITCH.x + PITCH.width - BALL.radius) {
          ball.x = PITCH.x + PITCH.width - BALL.radius;
          ball.vx = -Math.abs(ball.vx) * BALL.bounce;
        }
      }
      // Goals: the whole ball over the line, inside the mouth. Team 0 attacks
      // the right goal, team 1 the left, so each line credits the attacker.
      if (ball.x < PITCH.x - BALL.radius && inMouth) this.scoreGoal(1);
      else if (ball.x > PITCH.x + PITCH.width + BALL.radius && inMouth) this.scoreGoal(0);
    }

    // Skid trail for the shot flash and fast balls.
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 380) {
      this.trail.push({ x: ball.x, y: ball.y, t: 0 });
      if (this.trail.length > 26) this.trail.shift();
    }
    for (const t of this.trail) t.t += dt;
    this.trail = this.trail.filter((t) => t.t < 0.3);

    if (this.clock <= 0 && this.phase === PHASE_PLAY) {
      this.clock = 0;
      this.phase = PHASE_OVER;
    }
  }

  scoreGoal(team) {
    this.score[team] += 1;
    this.scorer = team;
    this.ball.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.phase = PHASE_GOAL;
    this.goalTimer = GOAL_BANNER_SECONDS;
    this.lastEvent = 'goal';
    this.addSplash(this.ball.x, goalCentreY(), 10);
  }

  clockText() {
    const total = Math.max(0, Math.ceil(this.clock));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  leader() {
    if (this.score[0] === this.score[1]) return -1;
    return this.score[0] > this.score[1] ? 0 : 1;
  }
}

export { STEP };
