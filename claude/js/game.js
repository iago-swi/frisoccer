// Frisoccer - match rules, ball physics and computer players.
// No drawing and no sound here: the game reports what happened through
// G.events, and render.js / audio.js react to it.
(function (FS) {
  'use strict';

  const L = FS.L, W = FS.W, GOAL = FS.GOAL;
  const G = FS.game = { events: [] };

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hyp = Math.hypot;
  const emit = (type, data) => G.events.push({ type: type, data: data });

  // Positions as fractions of the pitch for a team attacking to the right:
  // keeper, 2 defenders, 2 midfielders, 2 forwards.
  const FORM = [[0.02, 0.5], [0.2, 0.3], [0.2, 0.7], [0.4, 0.22], [0.4, 0.78], [0.6, 0.4], [0.6, 0.6]];
  const KICKOFF = [[0.02, 0.5], [0.18, 0.3], [0.18, 0.7], [0.32, 0.22], [0.32, 0.78], [0.44, 0.34], [0.46, 0.66]];
  const BASE_SPEED = 250;
  const GRAVITY = 900;

  function aiTeam(t) { return t === 1 || G.demo; }
  function teamLevel(t) { return t === 1 ? G.level : FS.HOME_AI; }

  function homePos(p, table) {
    const f = table[p.idx];
    return { x: G.dir[p.team] > 0 ? f[0] * L : L - f[0] * L, y: f[1] * W };
  }

  function speedOf(p) {
    let s = BASE_SPEED;
    if (p !== G.ctrl) s *= teamLevel(p.team).speed;
    if (p.gk) s *= 0.9;
    if (G.ball.owner === p) s *= 0.9;
    return s;
  }

  // ---------------------------------------------------------------- setup

  G.reset = function (levelIdx, demo) {
    G.level = FS.DIFFICULTIES[levelIdx] || FS.DIFFICULTIES[0];   // difficulty settings of the computer team
    G.levelIdx = levelIdx || 0;
    G.demo = !!demo;
    G.score = [0, 0];
    G.half = 1;
    G.clock = 0;
    G.time = 0;
    G.timer = 0;
    G.dir = [1, -1];
    G.events.length = 0;
    G.goalInfo = null;
    G.breakType = null;
    G.players = [];
    for (let t = 0; t < 2; t++) {
      FS.TEAMS[t].players.forEach(function (info, i) {
        G.players.push({
          team: t, idx: i, gk: i === 0, info: info,
          x: 0, y: 0, z: 0, vx: 0, vy: 0, wx: 0, wy: 0,
          fx: G.dir[t], fy: 0, side: G.dir[t], phase: Math.random() * 6,
          stun: 0, down: false, kickCd: 0, tackleCd: 0, immune: 0,
          slide: 0, slideX: 0, slideY: 0,
          dive: 0, diveDir: 0, diveSpeed: 0,
          kickAnim: 0, hold: 0, charge: 0, charging: false, celebrate: false
        });
      });
    }
    G.ball = { x: L / 2, y: W / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, target: null, lastTouch: 0, lastKicker: null, kickTime: -9, spin: 0 };
    G.ctrl = G.demo ? null : G.players[5];
    G.chaser = [null, null];
    G.cover = [null, null];
    snapKickoff();
    startRestart('kickoff', 0, L / 2, W / 2);
  };

  function clearState(p) {
    p.vx = p.vy = p.wx = p.wy = 0;
    p.z = 0;
    p.stun = 0; p.down = false; p.slide = 0; p.dive = 0;
    p.kickCd = 0; p.tackleCd = 0; p.immune = 0; p.kickAnim = 0;
    p.charge = 0; p.charging = false; p.celebrate = false; p.hold = 0;
  }

  function snapKickoff() {
    for (const p of G.players) {
      const h = homePos(p, KICKOFF);
      p.x = h.x; p.y = h.y;
      clearState(p);
      p.fx = G.dir[p.team]; p.fy = 0; p.side = G.dir[p.team];
    }
  }

  // -------------------------------------------------------------- helpers

  function steer(p, tx, ty, speed) {
    const dx = tx - p.x, dy = ty - p.y, d = hyp(dx, dy);
    if (d < 3) { p.wx = 0; p.wy = 0; return d; }
    const s = Math.min(speed, d * 8);
    p.wx = dx / d * s;
    p.wy = dy / d * s;
    return d;
  }

  function nearestOpponent(p) {
    let best = null, bd = 1e9;
    for (const q of G.players) {
      if (q.team === p.team || q.gk) continue;
      const d = hyp(q.x - p.x, q.y - p.y);
      if (d < bd) { bd = d; best = q; }
    }
    return { o: best, d: bd };
  }

  // Where can this player meet the moving ball?
  function intercept(p) {
    const b = G.ball, sp = speedOf(p);
    let x = b.x, y = b.y, vx = b.vx, vy = b.vy;
    for (let t = 0; t <= 1.6; t += 0.1) {
      if (hyp(x - p.x, y - p.y) <= sp * t + 14) break;
      x += vx * 0.1; y += vy * 0.1;
      vx *= 0.9; vy *= 0.9;
    }
    return { x: clamp(x, -20, L + 20), y: clamp(y, -10, W + 10) };
  }

  function possTeam() {
    const b = G.ball;
    return b.owner ? b.owner.team : b.lastTouch;
  }

  function formationTarget(p) {
    const d = G.dir[p.team], b = G.ball;
    if (p.gk) return { x: d > 0 ? 26 : L - 26, y: W / 2 };
    const h = homePos(p, FORM);
    const own = possTeam() === p.team;
    const push = (own ? 0.09 : -0.05) * L * d * (p.idx >= 3 ? 1 : 0.5);
    return {
      x: clamp(h.x + (b.x - L / 2) * 0.6 + push, 40, L - 40),
      y: clamp(h.y + (b.y - W / 2) * 0.3, 30, W - 30)
    };
  }

  function gain(p) {
    const b = G.ball;
    b.owner = p;
    b.target = null;
    b.lastTouch = p.team;
    b.lastKicker = p;
    b.vz = 0;
    p.hold = 0;
    p.immune = 0.45;
    p.charge = 0;
    p.charging = false;
  }

  function kick(p, ux, uy, speed, vz) {
    const b = G.ball;
    b.owner = null;
    b.target = null;
    b.x = p.x + ux * 16;
    b.y = p.y + uy * 14;
    b.z = Math.max(b.z, 1);
    b.vx = ux * speed;
    b.vy = uy * speed;
    b.vz = vz;
    b.lastTouch = p.team;
    b.lastKicker = p;
    b.kickTime = G.time;
    p.kickCd = 0.35;
    p.kickAnim = 0.22;
    p.hold = 0;
    p.fx = ux; p.fy = uy;
    if (Math.abs(ux) > 0.15) p.side = Math.sign(ux);
    emit('kick', { power: speed });
  }

  function passTo(p, m) {
    const lx = m.x + m.vx * 0.35, ly = m.y + m.vy * 0.35;
    const dx = lx - p.x, dy = ly - p.y, d = Math.max(1, hyp(dx, dy));
    const speed = clamp(260 + d * 1.15, 380, 800);
    kick(p, dx / d, dy / d, speed, d > 420 ? 270 : 40);
    G.ball.target = m;
  }

  function startSlide(p, ux, uy) {
    p.slide = 0.38;
    p.slideX = ux; p.slideY = uy;
    p.fx = ux; p.fy = uy;
    if (Math.abs(ux) > 0.15) p.side = Math.sign(ux);
    p.tackleCd = 0;
    emit('slide');
  }

  // ------------------------------------------------------ computer players

  function bestPass(p, anyDirection) {
    const d = G.dir[p.team];
    let best = null, bs = -1e9;
    for (const m of G.players) {
      if (m.team !== p.team || m === p || m.gk || m.stun > 0) continue;
      const dist = hyp(m.x - p.x, m.y - p.y);
      if (dist < 110 || dist > 720) continue;
      const forward = (m.x - p.x) * d;
      if (!anyDirection && forward < 50) continue;
      const open = nearestOpponent(m).d;
      if (open < 75) continue;
      const s = forward * 0.6 + Math.min(open, 220) - dist * 0.15;
      if (s > bs) { bs = s; best = m; }
    }
    return best;
  }

  function cpuShoot(p) {
    const lvl = teamLevel(p.team);
    const goalX = G.dir[p.team] > 0 ? L : 0;
    const ty = rand(GOAL.y0 + 16, GOAL.y1 - 16) + rand(-lvl.aim, lvl.aim);
    const dx = goalX - p.x, dy = ty - p.y, d = Math.max(1, hyp(dx, dy));
    kick(p, dx / d, dy / d, rand(800, 940) * lvl.shot, rand(110, 300));
    emit('shot');
  }

  function thinkCarrier(p, dt) {
    p.hold += dt;
    const d = G.dir[p.team];
    const goalX = d > 0 ? L : 0;
    const dxg = Math.abs(goalX - p.x);
    const opp = nearestOpponent(p);

    if (dxg < 480 && Math.abs(p.y - W / 2) < 250 && p.hold > 0.3) {
      if (dxg < 280 || Math.random() < 2.5 * dt) { cpuShoot(p); return; }
    }
    if (p.hold > 0.5 && opp.d < 75 && Math.random() < 4 * dt) {
      const m = bestPass(p, p.hold > 2);
      if (m) { passTo(p, m); return; }
    }
    if (p.hold > 1.2 && Math.random() < 0.35 * dt) {
      const m = bestPass(p, false);
      if (m) { passTo(p, m); return; }
    }
    // Dribble towards goal, swerving around the nearest opponent in the way.
    let ty = p.y + (W / 2 - p.y) * 0.5;
    if (opp.o && opp.d < 130 && (opp.o.x - p.x) * d > -10) {
      ty = p.y + (p.y >= opp.o.y ? 1 : -1) * 140;
    }
    steer(p, goalX - d * 60, clamp(ty, 40, W - 40), speedOf(p));
  }

  function keeperDistribute(p) {
    let best = null, bs = -1;
    for (const m of G.players) {
      if (m.team !== p.team || m.gk || m.idx > 4) continue;
      const open = nearestOpponent(m).d;
      if (open > bs) { bs = open; best = m; }
    }
    if (best) {
      passTo(p, best);
      G.ball.vz = Math.max(G.ball.vz, 250);
    } else {
      kick(p, G.dir[p.team], 0, 700, 300);
    }
  }

  function startDive(p, dirY, speed) {
    p.dive = 0.5;
    p.diveDir = dirY;
    p.diveSpeed = speed;
    emit('dive');
  }

  function thinkKeeper(p, dt) {
    const b = G.ball, d = G.dir[p.team];
    const gx = d > 0 ? 0 : L;           // own goal line
    const lvl = teamLevel(p.team);
    const spd = speedOf(p);

    if (b.owner === p) {
      p.hold += dt;
      p.wx = p.wy = 0;
      p.fx = d; p.fy = 0; p.side = d;
      if (p.hold > 0.9) keeperDistribute(p);
      return;
    }

    const distLine = Math.abs(b.x - gx);

    // A shot is coming: move across, or dive if there is no time left.
    if (!b.owner && b.vx * -d > 200 && G.time - b.kickTime > lvl.react) {
      const t = (p.x - b.x) / b.vx;
      if (t > 0 && t < 1.0) {
        const yh = b.y + b.vy * t;
        if (yh > GOAL.y0 - 40 && yh < GOAL.y1 + 40) {
          const dy = yh - p.y;
          if (Math.abs(dy) > 34 && t < 0.5) {
            startDive(p, Math.sign(dy), Math.min(lvl.dive, Math.abs(dy) / Math.max(t, 0.12)));
            return;
          }
          steer(p, p.x, yh, spd * 1.15);
          return;
        }
      }
    }

    const inBox = distLine < 250 && b.y > GOAL.y0 - 110 && b.y < GOAL.y1 + 110;

    // A slow loose ball in the box: go and pick it up.
    if (!b.owner && inBox && hyp(b.vx, b.vy) < 380) {
      let oppD = 1e9;
      for (const q of G.players) {
        if (q.team !== p.team) oppD = Math.min(oppD, hyp(q.x - b.x, q.y - b.y));
      }
      if (hyp(p.x - b.x, p.y - b.y) < oppD + 40) { steer(p, b.x, b.y, spd); return; }
    }

    // An attacker runs in alone: come out to meet him.
    if (b.owner && b.owner.team !== p.team && distLine < 170 && inBox) {
      steer(p, b.x, b.y, spd);
      return;
    }

    const adv = clamp((420 - distLine) * 0.18, 0, 60);
    steer(p, gx + d * (26 + adv), clamp(W / 2 + (b.y - W / 2) * 0.55, GOAL.y0 + 18, GOAL.y1 - 18), spd);
    p.side = d;
  }

  function computeRoles() {
    const b = G.ball;
    const bx = b.x + b.vx * 0.25, by = b.y + b.vy * 0.25;
    for (let t = 0; t < 2; t++) {
      let c1 = null, d1 = 1e9, c2 = null, d2 = 1e9;
      for (const p of G.players) {
        if (p.team !== t || p.gk || p.stun > 0) continue;
        if (!aiTeam(t) && p === G.ctrl) continue;
        const d = hyp(p.x - bx, p.y - by);
        if (d < d1) { c2 = c1; d2 = d1; c1 = p; d1 = d; }
        else if (d < d2) { c2 = p; d2 = d; }
      }
      if (aiTeam(t)) {
        G.chaser[t] = c1;
        G.cover[t] = teamLevel(t).cover ? c2 : null;
      } else {
        G.chaser[t] = null;   // the human is the one chasing
        G.cover[t] = c1;
      }
    }
  }

  function think(p, dt) {
    if (p.gk) { thinkKeeper(p, dt); return; }
    if (p === G.ctrl) return;
    const b = G.ball, t = p.team;
    if (b.owner === p) { if (aiTeam(t)) thinkCarrier(p, dt); return; }
    const spd = speedOf(p);

    if (b.target === p && !b.owner) {
      const ip = intercept(p);
      steer(p, ip.x, ip.y, spd);
      return;
    }

    const oppHas = b.owner && b.owner.team !== t;
    const ownHas = b.owner && b.owner.team === t;

    if (G.chaser[t] === p && !ownHas) {
      if (oppHas) {
        if (!b.owner.gk) {
          const o = b.owner;
          steer(p, b.x + o.vx * 0.15, b.y + o.vy * 0.15, spd);
          const d = hyp(p.x - b.x, p.y - b.y);
          if (d < 60 && d > 24 && p.tackleCd <= 0 && Math.random() < teamLevel(t).slide * dt) {
            startSlide(p, (b.x - p.x) / d, (b.y - p.y) / d);
          }
          return;
        }
      } else if (!(b.target && b.target.team === t)) {
        const ip = intercept(p);
        steer(p, ip.x, ip.y, spd);
        return;
      }
    }

    if (G.cover[t] === p && oppHas && !b.owner.gk) {
      const gx = G.dir[t] > 0 ? 0 : L;
      if (!aiTeam(t) && Math.abs(b.x - gx) < L * 0.5) {
        // Your team-mate goes for the ball once the rivals are in your half,
        // so the defence works even when you are elsewhere.
        const o = b.owner;
        steer(p, b.x + o.vx * 0.15, b.y + o.vy * 0.15, spd);
        const d = hyp(p.x - b.x, p.y - b.y);
        if (d < 60 && d > 24 && p.tackleCd <= 0 && Math.random() < teamLevel(t).slide * dt) {
          startSlide(p, (b.x - p.x) / d, (b.y - p.y) / d);
        }
        return;
      }
      // Otherwise stand between the ball and our goal.
      steer(p, b.x + (gx - b.x) * 0.3, b.y + (W / 2 - b.y) * 0.3, spd);
      return;
    }

    const f = formationTarget(p);
    const d = hyp(f.x - p.x, f.y - p.y);
    if (d < 14) {
      p.wx = p.wy = 0;
      if (Math.abs(b.x - p.x) > 20) p.side = Math.sign(b.x - p.x);
    } else {
      steer(p, f.x, f.y, spd * (d > 120 ? 1 : 0.7));
    }
  }

  // ---------------------------------------------------------- human player

  function findPassTarget(p, ux, uy) {
    let best = null, bs = -1e9;
    for (const m of G.players) {
      if (m.team !== p.team || m === p || m.gk) continue;
      const dx = m.x - p.x, dy = m.y - p.y, d = hyp(dx, dy);
      if (d < 70 || d > 760) continue;
      const cos = (dx * ux + dy * uy) / d;
      if (cos < 0.5) continue;
      const s = cos * 1.5 - d / 900;
      if (s > bs) { bs = s; best = m; }
    }
    return best;
  }

  function humanKick(p, c, ix, iy, hasDir) {
    const d = G.dir[p.team];
    const goalX = d > 0 ? L : 0;
    const dxg = Math.abs(goalX - p.x);
    const ux = hasDir ? ix : p.fx, uy = hasDir ? iy : p.fy;
    const facingGoal = ux * d > 0.2;

    if (facingGoal && dxg < 520 && (c >= 0.28 || dxg < 330)) {
      // Shot: aimed at the goal for you; up / down picks the corner.
      // With no up / down pressed, it goes to the side the keeper left open.
      const keeper = keeperOf(1 - p.team);
      const aimed = hasDir && Math.abs(iy) > 0.3;
      const pick = aimed ? Math.sign(iy) : (keeper.y < W / 2 ? 1 : -1);
      const ty = W / 2 + pick * (aimed ? 82 : 58) + rand(-30, 30);
      const dx = goalX - p.x, dy = ty - p.y, n = Math.max(1, hyp(dx, dy));
      kick(p, dx / n, dy / n, 780 + 240 * c, 110 + 200 * c);
      emit('shot');
      return;
    }
    if (c < 0.28) {
      const m = findPassTarget(p, ux, uy);
      if (m) passTo(p, m); else kick(p, ux, uy, 520, 60);
      return;
    }
    kick(p, ux, uy, 600 + 380 * c, 150 + 230 * c);   // long ball
  }

  function human(p, inp, dt) {
    if (!p || p.stun > 0 || p.slide > 0) return;
    let ix = inp.x, iy = inp.y;
    const m = hyp(ix, iy), spd = speedOf(p);
    if (m > 0) {
      ix /= m; iy /= m;
      p.wx = ix * spd;
      p.wy = iy * spd * 0.85;
      p.fx = ix; p.fy = iy;
      if (ix) p.side = Math.sign(ix);
    } else {
      p.wx = p.wy = 0;
    }
    if (G.ball.owner === p) {
      if (inp.kickPressed) { p.charging = true; p.charge = 0; }
      if (p.charging) {
        if (inp.kickHeld) p.charge = Math.min(1, p.charge + dt / 0.55);
        if (inp.kickReleased || !inp.kickHeld || p.charge >= 1) {
          const c = p.charge;
          p.charging = false; p.charge = 0;
          humanKick(p, c, ix, iy, m > 0);
        }
      }
    } else {
      p.charging = false; p.charge = 0;
      if (inp.kickPressed && p.kickCd <= 0) {
        const b = G.ball, dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy);
        if (d < 100 && d > 1) startSlide(p, dx / d, dy / d);
        else startSlide(p, p.fx, p.fy);
      }
    }
  }

  function selectControl() {
    const b = G.ball;
    if (b.owner && b.owner.team === 0 && !b.owner.gk) { G.ctrl = b.owner; return; }
    if (b.target && b.target.team === 0 && !b.target.gk) { G.ctrl = b.target; return; }
    if (G.ctrl && G.ctrl.slide > 0) return;
    const bx = b.x + b.vx * 0.25, by = b.y + b.vy * 0.25;
    let best = null, bd = 1e9;
    for (const p of G.players) {
      if (p.team !== 0 || p.gk) continue;
      let d = hyp(p.x - bx, p.y - by);
      if (p.stun > 0) d += 150;
      if (p === G.ctrl) d -= 60;      // do not flicker between two players
      if (d < bd) { bd = d; best = p; }
    }
    if (best) G.ctrl = best;
  }

  // -------------------------------------------------------------- movement

  function tick(p, dt) {
    if (p.stun > 0) { p.stun -= dt; if (p.stun <= 0) { p.stun = 0; p.down = false; } }
    if (p.kickCd > 0) p.kickCd -= dt;
    if (p.tackleCd > 0) p.tackleCd -= dt;
    if (p.immune > 0) p.immune -= dt;
    if (p.kickAnim > 0) p.kickAnim -= dt;
    if (p.slide > 0) {
      p.slide -= dt;
      if (p.slide <= 0) {
        p.slide = 0;
        if (G.ball.owner !== p) { p.stun = Math.max(p.stun, 0.35); p.down = true; }
      }
    }
    if (p.dive > 0) {
      p.dive -= dt;
      if (p.dive <= 0) {
        p.dive = 0; p.z = 0;
        if (G.ball.owner !== p) { p.stun = 0.4; p.down = true; }
      }
    }
  }

  function integrate(p, dt) {
    if (p.dive > 0) {
      const left = p.dive / 0.5;
      p.vx = 0;
      p.vy = p.diveDir * p.diveSpeed * (left > 0.3 ? 1 : left / 0.3);
      p.z = Math.sin(Math.min(1, (0.5 - p.dive) / 0.4) * Math.PI) * 22;
    } else if (p.slide > 0) {
      const s = BASE_SPEED * 1.7 * (0.4 + 0.6 * p.slide / 0.38);
      p.vx = p.slideX * s; p.vy = p.slideY * s;
    } else if (p.stun > 0) {
      const k = Math.exp(-8 * dt);
      p.vx *= k; p.vy *= k;
    } else {
      const k = Math.min(1, dt * 10);
      p.vx += (p.wx - p.vx) * k;
      p.vy += (p.wy - p.vy) * k;
    }
    p.x = clamp(p.x + p.vx * dt, -50, L + 50);
    p.y = clamp(p.y + p.vy * dt, -24, W + 40);
    const sp = hyp(p.vx, p.vy);
    if (sp > 25 && p.slide <= 0 && p.stun <= 0 && p.dive <= 0) {
      p.fx = p.vx / sp; p.fy = p.vy / sp;
      if (Math.abs(p.vx) > 20) p.side = Math.sign(p.vx);
    }
    p.phase += sp * dt * 0.055;
  }

  function separate() {
    const ps = G.players;
    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], c = ps[j];
        const dx = c.x - a.x, dy = c.y - a.y, d = hyp(dx, dy);
        if (d < 18 && d > 0.01) {
          const push = (18 - d) / 2;
          a.x -= dx / d * push; a.y -= dy / d * push;
          c.x += dx / d * push; c.y += dy / d * push;
        }
      }
    }
  }

  // ------------------------------------------------------------------ ball

  function updateBall(dt) {
    const b = G.ball;
    if (b.owner) {
      const o = b.owner;
      const wob = Math.sin(o.phase * 2) * 3;
      b.x = o.x + o.fx * (15 + wob);
      b.y = o.y + o.fy * 11 + 1;
      b.z = o.gk ? 36 : 0;
      b.vx = o.vx; b.vy = o.vy; b.vz = 0;
      b.spin += hyp(o.vx, o.vy) * dt * 0.05 * (o.side || 1);
      return;
    }
    const px = b.x;
    b.vz -= GRAVITY * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) {
      b.z = 0;
      if (b.vz < -90) { b.vz = -b.vz * 0.52; emit('bounce'); }
      else b.vz = 0;
    }
    const k = Math.exp(-(b.z <= 0.5 ? 1.0 : 0.15) * dt);
    b.vx *= k; b.vy *= k;
    b.spin += b.vx * dt * 0.06;
    if (G.mode === 'play') goalFrame(px);
  }

  // Posts and crossbar.
  function goalFrame(prevX) {
    const b = G.ball;
    for (const gx of [0, L]) {
      const crossed = gx === 0 ? (prevX >= 0 && b.x < 0) : (prevX <= L && b.x > L);
      if (!crossed) continue;
      const nearPost = Math.abs(b.y - GOAL.y0) < 8 || Math.abs(b.y - GOAL.y1) < 8;
      const inY = b.y > GOAL.y0 && b.y < GOAL.y1;
      const bar = inY && b.z >= GOAL.h - 4 && b.z < GOAL.h + 8;
      if ((nearPost && b.z < GOAL.h + 6) || bar) {
        b.x = gx + (gx === 0 ? 3 : -3);
        b.vx = -b.vx * 0.5;
        b.vy += rand(-90, 90);
        if (bar) b.vz = -Math.abs(b.vz) * 0.5;
        emit('post');
      }
    }
  }

  function keeperSave(k) {
    const b = G.ball;
    const sp = hyp(b.vx, b.vy);
    if (sp > 780 && Math.random() < 0.3) {
      b.vx = -b.vx * 0.35;
      b.vy = b.vy * 0.3 + rand(-220, 220);
      b.vz = 200;
      b.lastTouch = k.team;
      b.target = null;
      k.kickCd = 0.4;
      emit('parry');
    } else {
      gain(k);
      emit('catch', { shot: sp > 500 });
    }
  }

  function interactions() {
    const b = G.ball;
    if (!b.owner) {
      let best = null, bd = 1e9;
      for (const p of G.players) {
        if (p.stun > 0 || p.kickCd > 0) continue;
        const reach = p.gk ? (p.dive > 0 ? 38 : 24) : (p.slide > 0 ? 24 : 17);
        const zr = p.gk ? 112 : 30;
        if (b.z > zr) continue;
        const d = hyp(p.x - b.x, p.y - b.y);
        if (d < reach && d < bd) { bd = d; best = p; }
      }
      if (best) { if (best.gk) keeperSave(best); else gain(best); }
      return;
    }
    const o = b.owner;
    if (o.immune > 0 || o.gk) return;
    for (const q of G.players) {
      if (q.team === o.team || q.stun > 0 || q.tackleCd > 0 || q.dive > 0) continue;
      const reach = q.slide > 0 ? 27 : (q.gk ? 24 : 19);
      if (hyp(q.x - b.x, q.y - b.y) > reach) continue;
      const chance = q.slide > 0 ? 0.85 : q.gk ? 0.65 : (q === G.ctrl ? 0.6 : teamLevel(q.team).steal);
      if (Math.random() < chance) {
        o.stun = 0.5;
        o.down = q.slide > 0;
        o.kickCd = 0.7;
        o.charging = false; o.charge = 0;
        emit('tackle');
        gain(q);
        return;
      }
      q.tackleCd = 0.55;
    }
  }

  // ----------------------------------------------------------------- rules

  function keeperOf(team) { return G.players[team * 7]; }

  function startRestart(type, team, x, y) {
    const b = G.ball;
    G.mode = 'restart';
    b.owner = null; b.target = null;
    b.x = x; b.y = y; b.z = 0;
    b.vx = b.vy = b.vz = 0;
    b.lastTouch = team;
    let taker = null;
    if (type === 'goalkick') taker = keeperOf(team);
    else if (type === 'kickoff') taker = G.players[team * 7 + 5];
    else {
      let bd = 1e9;
      for (const p of G.players) {
        if (p.team !== team || p.gk) continue;
        const d = hyp(p.x - x, p.y - y);
        if (d < bd) { bd = d; taker = p; }
      }
    }
    G.restart = { type: type, team: team, taker: taker, t: 0, x: x, y: y };
    if (team === 0 && !taker.gk && !G.demo) G.ctrl = taker;
    if (type !== 'kickoff') emit('out', { type: type });
  }

  function updateRestart(dt) {
    const r = G.restart, b = G.ball;
    r.t += dt;
    let ready = true;
    const takerX = clamp(r.x - G.dir[r.team] * 13, 6, L - 6);
    for (const p of G.players) {
      tick(p, dt);
      p.stun = 0; p.down = false; p.slide = 0; p.dive = 0; p.z = 0; p.celebrate = false;
      let tx, ty, d;
      if (p === r.taker) {
        tx = takerX; ty = r.y;
        d = steer(p, tx, ty, 430);
        if (d > 6) ready = false;
      } else if (r.type === 'kickoff') {
        const h = homePos(p, KICKOFF);
        d = steer(p, h.x, h.y, 480);
        if (d > 14) ready = false;
      } else {
        const f = formationTarget(p);
        tx = f.x; ty = f.y;
        const dx = tx - b.x, dy = ty - b.y, dd = hyp(dx, dy);
        if (dd < 115 && !p.gk) {
          const ux = dd > 1 ? dx / dd : -G.dir[p.team], uy = dd > 1 ? dy / dd : 0;
          tx = clamp(b.x + ux * 120, 20, L - 20);
          ty = clamp(b.y + uy * 120, 20, W - 20);
        }
        steer(p, tx, ty, 330);
      }
      integrate(p, dt);
    }
    b.x = r.x; b.y = r.y; b.z = 0; b.vx = b.vy = b.vz = 0;

    if ((ready && r.t > 1.1) || r.t > 4.5) {
      const p = r.taker, d = G.dir[p.team];
      if (r.type === 'kickoff') {
        for (const q of G.players) {
          const h = homePos(q, KICKOFF);
          q.x = h.x; q.y = h.y; q.vx = q.vy = 0;
          q.side = G.dir[q.team];
        }
      }
      p.x = takerX; p.y = r.y; p.vx = p.vy = 0;
      p.fx = d; p.fy = 0; p.side = d;
      if (r.type === 'throwin' || r.type === 'corner') {
        p.fx = d * 0.6; p.fy = r.y < W / 2 ? 0.8 : -0.8;
      }
      G.mode = 'play';
      gain(p);
      p.immune = 0.9;
      b.kickTime = G.time;
      if (p.team === 0 && !p.gk && !G.demo) G.ctrl = p;
      emit('whistle', { long: false });
    }
  }

  function scoreGoal(team) {
    const b = G.ball;
    G.score[team]++;
    G.mode = 'goal';
    G.timer = 3.6;
    const k = b.lastKicker;
    G.goalInfo = { team: team, scorer: k, own: !!(k && k.team !== team) };
    b.owner = null; b.target = null;
    emit('goal', G.goalInfo);
  }

  function updateGoal(dt) {
    const info = G.goalInfo, b = G.ball;
    G.timer -= dt;
    const hero = info.scorer && info.scorer.team === info.team ? info.scorer : null;
    for (const p of G.players) {
      tick(p, dt);
      p.wx = p.wy = 0;
      if (p.team === info.team) {
        p.celebrate = true;
        if (hero && p !== hero && !p.gk && hyp(p.x - hero.x, p.y - hero.y) > 46) steer(p, hero.x, hero.y, 210);
      }
      integrate(p, dt);
    }
    separate();
    updateBall(dt);
    // Keep the ball in the net.
    const right = b.x > L / 2;
    const back = right ? L + GOAL.depth - 8 : -GOAL.depth + 8;
    if (right ? b.x > back : b.x < back) { b.x = back; b.vx *= -0.15; b.vy *= 0.5; }
    if (b.y < GOAL.y0 + 6) { b.y = GOAL.y0 + 6; b.vy *= -0.3; }
    if (b.y > GOAL.y1 - 6) { b.y = GOAL.y1 - 6; b.vy *= -0.3; }
    if (b.z > GOAL.h * 0.7) { b.z = GOAL.h * 0.7; b.vz = -Math.abs(b.vz) * 0.2; }
    const k = Math.exp(-3 * dt);
    b.vx *= k; b.vy *= k;
    if (G.timer <= 0) {
      for (const p of G.players) p.celebrate = false;
      startRestart('kickoff', 1 - info.team, L / 2, W / 2);
    }
  }

  function endHalf() {
    emit('whistle', { long: true });
    G.mode = 'break';
    G.breakType = G.half === 1 ? 'half' : 'full';
    G.timer = 4;
    G.ball.owner = null; G.ball.target = null;
    if (G.breakType === 'full') {
      emit('fulltime', { score: G.score.slice() });
      const winner = G.score[0] === G.score[1] ? -1 : (G.score[0] > G.score[1] ? 0 : 1);
      for (const p of G.players) p.celebrate = p.team === winner;
    }
  }

  function updateBreak(dt) {
    for (const p of G.players) {
      tick(p, dt);
      p.wx = p.wy = 0;
      integrate(p, dt);
    }
    updateBall(dt);
    if (G.breakType === 'half') {
      G.timer -= dt;
      if (G.timer <= 0) {
        G.half = 2;
        G.clock = 0;
        G.dir = [-1, 1];
        snapKickoff();
        startRestart('kickoff', 1, L / 2, W / 2);
      }
    }
  }

  function checkRules() {
    const b = G.ball;
    if (b.x < 0 || b.x > L) {
      const right = b.x > L;
      const att = G.dir[0] === (right ? 1 : -1) ? 0 : 1;
      const def = 1 - att;
      if (b.y > GOAL.y0 && b.y < GOAL.y1 && b.z < GOAL.h) { scoreGoal(att); return; }
      if (b.lastTouch === def) startRestart('corner', att, right ? L - 6 : 6, b.y < W / 2 ? 6 : W - 6);
      else startRestart('goalkick', def, right ? L - 110 : 110, W / 2);
      return;
    }
    if (b.y < 0 || b.y > W) {
      startRestart('throwin', 1 - b.lastTouch, clamp(b.x, 30, L - 30), b.y < 0 ? 5 : W - 5);
    }
  }

  function updatePlay(dt, inp) {
    const b = G.ball;
    G.clock += dt;
    if (b.target && G.time - b.kickTime > 2.5) b.target = null;
    if (!G.demo) selectControl();
    computeRoles();
    for (const p of G.players) {
      tick(p, dt);
      if (p.stun > 0 || p.slide > 0 || p.dive > 0) continue;
      think(p, dt);
    }
    if (!G.demo) human(G.ctrl, inp, dt);
    for (const p of G.players) integrate(p, dt);
    separate();
    updateBall(dt);
    interactions();
    if (G.mode === 'play') checkRules();
    if (G.mode === 'play' && G.clock >= FS.HALF_SECONDS) endHalf();
  }

  const NO_INPUT = { x: 0, y: 0, kickPressed: false, kickHeld: false, kickReleased: false };

  G.update = function (dt, inp) {
    G.time += dt;
    inp = inp || NO_INPUT;
    if (G.mode === 'play') updatePlay(dt, inp);
    else if (G.mode === 'restart') updateRestart(dt);
    else if (G.mode === 'goal') updateGoal(dt);
    else if (G.mode === 'break') updateBreak(dt);
  };

  // Match clock in football minutes and seconds (each half shows 45:00).
  G.matchClock = function () {
    const secs = Math.min(1, G.clock / FS.HALF_SECONDS) * 45 * 60 + (G.half - 1) * 45 * 60;
    return { min: Math.floor(secs / 60), sec: Math.floor(secs % 60) };
  };
})(window.FS);
