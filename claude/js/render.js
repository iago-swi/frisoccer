// Frisoccer - everything that is drawn: stadium, pitch, players, ball,
// scoreboard and the title / line-up screens.
(function (FS) {
  'use strict';

  const VW = FS.VW, VH = FS.VH, L = FS.L, W = FS.W, GOAL = FS.GOAL;
  const R = FS.render = { t: 0, excite: 0, confetti: [], camX: L / 2, hintTime: 0, stage: null, nextLevel: null, lastLevel: false };

  // The pitch is drawn as a tilted plane: the far touchline is smaller and
  // higher on the screen than the near one.
  const FAR_S = 0.68, NEAR_S = 1.0, Y_FAR = 236, Y_NEAR = 506;
  const STANDS_H = 206;
  const INK = '#1b1b22';
  const YELLOW = '#ffd43b';

  function P(x, y, z) {
    const t = y / W;
    const s = FAR_S + (NEAR_S - FAR_S) * t;
    return [VW / 2 + (x - R.camX) * s, Y_FAR + (Y_NEAR - Y_FAR) * t - (z || 0) * s, s];
  }

  const text = function (ctx, str, x, y, px, col, opt) { FS.drawText(ctx, str, x, y, px, col, opt); };

  function panel(ctx, x, y, w, h, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  // ---------------------------------------------------------------- camera

  R.resetCamera = function () { R.camX = L / 2; };

  R.updateCamera = function (dt, G) {
    const b = G.ball;
    const target = Math.max(300, Math.min(L - 300, b.x + b.vx * 0.3));
    R.camX += (target - R.camX) * Math.min(1, dt * 4);
  };

  // --------------------------------------------------------------- stadium

  let fallbackStands = null;
  function makeFallbackStands() {
    const c = document.createElement('canvas');
    c.width = 800; c.height = 200;
    const x = c.getContext('2d');
    x.fillStyle = '#1c2f5e'; x.fillRect(0, 0, 800, 200);
    x.fillStyle = '#8f949c'; x.fillRect(0, 34, 800, 166);
    const cols = ['#e03131', '#f08c00', '#ffd43b', '#2f9e44', '#1c7ed6', '#ae3ec9', '#f1f3f5'];
    let seed = 7;
    const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let row = 0; row < 11; row++) {
      for (let i = 0; i < 58; i++) {
        x.fillStyle = cols[Math.floor(rnd() * cols.length)];
        x.beginPath();
        x.arc(i * 14 + (row % 2) * 7 + 4, 48 + row * 12, 5, 0, 7);
        x.fill();
      }
    }
    x.fillStyle = '#b7bbc2'; x.fillRect(0, 180, 800, 20);
    return c;
  }

  function drawStands(ctx) {
    ctx.fillStyle = '#14224a';
    ctx.fillRect(0, 0, VW, STANDS_H);
    let img = (R.stage && FS.assets.backdrops[R.stage.key]) || FS.assets.stands;
    if (!img) img = fallbackStands || (fallbackStands = makeFallbackStands());
    const bob = R.excite > 0 ? Math.sin(R.t * 20) * 2.5 * R.excite : 0;
    const h = STANDS_H + 6;
    const tw = h * img.width / img.height;
    const off = ((R.camX * 0.5) % (2 * tw) + 2 * tw) % (2 * tw);
    // Every second copy is mirrored, so the joins never show.
    for (let i = 0; i * tw - off < VW; i++) {
      const x = i * tw - off;
      if (x + tw < 0) continue;
      if (i % 2) {
        ctx.save();
        ctx.translate(x + tw, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -0.5, bob - 3, tw + 1, h);
        ctx.restore();
      } else {
        ctx.drawImage(img, x - 0.5, bob - 3, tw + 1, h);
      }
    }
  }

  const BOARD_TEXT = ['FRISOCCER', 'HOP FRI!', 'FAIR PLAY', 'GOOOAL!', 'OLD GANG', 'ALLEZ!'];
  const BOARD_COL = [['#1b1b22', '#ffd43b'], ['#c92a2a', '#ffffff'], ['#1c7ed6', '#ffffff'], ['#ffd43b', '#1b1b22'], ['#f5f3ea', '#1b1b22'], ['#2b8a3e', '#ffffff']];

  function drawBoards(ctx) {
    const by = -40, bw = 200;
    for (let i = -2; i * bw < L + 400; i++) {
      const a = P(i * bw, by, 0), b = P((i + 1) * bw, by, 0);
      if (b[0] < 0 || a[0] > VW) continue;
      const top = P(i * bw, by, 34)[1];
      const k = ((i % 6) + 6) % 6;
      ctx.fillStyle = BOARD_COL[k][0];
      ctx.fillRect(a[0], top, b[0] - a[0] + 0.5, a[1] - top);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(a[0], top, 1.5, a[1] - top);
      text(ctx, k === 1 && R.stage ? R.stage.name : BOARD_TEXT[k], (a[0] + b[0]) / 2, top + (a[1] - top - 14) / 2, 2, BOARD_COL[k][1], { align: 'center' });
    }
    // Shadow the boards throw on the grass.
    const l = P(-400, by, 0), r = P(L + 400, by, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(l[0], l[1], r[0] - l[0], 5);
  }

  // ----------------------------------------------------------------- pitch

  function quad(ctx, x0, y0, x1, y1, fill) {
    const a = P(x0, y0), b = P(x1, y0), c = P(x1, y1), d = P(x0, y1);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
    ctx.closePath();
    ctx.fill();
  }

  function seg(ctx, x0, y0, x1, y1) {
    const a = P(x0, y0), b = P(x1, y1);
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  }

  function arc(ctx, cx, cy, r, a0, a1) {
    const n = 28;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      const p = P(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
  }

  function drawPitch(ctx) {
    ctx.fillStyle = '#2a8a3c';
    ctx.fillRect(0, STANDS_H - 2, VW, VH - STANDS_H + 2);
    // Mown stripes.
    const sw = 125;
    for (let i = -4; i * sw < L + 500; i++) {
      const x0 = i * sw, x1 = x0 + sw;
      if (P(x1, W)[0] < -300 || P(x0, W)[0] > VW + 300) continue;
      quad(ctx, x0, -40, x1, W + 70, (i & 1) ? '#37a148' : '#2f9541');
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Outline and halfway line.
    seg(ctx, 0, 0, L, 0); seg(ctx, L, 0, L, W); seg(ctx, L, W, 0, W); seg(ctx, 0, W, 0, 0);
    seg(ctx, L / 2, 0, L / 2, W);
    arc(ctx, L / 2, W / 2, 110, 0, Math.PI * 2);
    // Penalty areas, goal areas, corner arcs.
    const py0 = GOAL.y0 - 110, py1 = GOAL.y1 + 110, gy0 = GOAL.y0 - 40, gy1 = GOAL.y1 + 40;
    for (const side of [0, 1]) {
      const gx = side ? L : 0, d = side ? -1 : 1;
      seg(ctx, gx, py0, gx + d * 260, py0); seg(ctx, gx + d * 260, py0, gx + d * 260, py1); seg(ctx, gx + d * 260, py1, gx, py1);
      seg(ctx, gx, gy0, gx + d * 90, gy0); seg(ctx, gx + d * 90, gy0, gx + d * 90, gy1); seg(ctx, gx + d * 90, gy1, gx, gy1);
      arc(ctx, gx + d * 180, W / 2, 110, side ? Math.PI * 0.75 : -Math.PI * 0.25, side ? Math.PI * 1.25 : Math.PI * 0.25);
      arc(ctx, gx, 0, 22, side ? Math.PI / 2 : 0, side ? Math.PI : Math.PI / 2);
      arc(ctx, gx, W, 22, side ? Math.PI : -Math.PI / 2, side ? Math.PI * 1.5 : 0);
    }
    ctx.stroke();
    // Spots.
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const sp of [[L / 2, W / 2], [180, W / 2], [L - 180, W / 2]]) {
      const p = P(sp[0], sp[1]);
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 4 * p[2], 2.4 * p[2], 0, 0, 7); ctx.fill();
    }
  }

  // ----------------------------------------------------------------- goals

  function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  function netQuad(ctx, a, b, c, d, nu, nv) {
    ctx.beginPath();
    for (let i = 0; i <= nu; i++) {
      const p = lerp3(a, b, i / nu), q = lerp3(d, c, i / nu);
      const p2 = P(p[0], p[1], p[2]), q2 = P(q[0], q[1], q[2]);
      ctx.moveTo(p2[0], p2[1]); ctx.lineTo(q2[0], q2[1]);
    }
    for (let j = 0; j <= nv; j++) {
      const p = lerp3(a, d, j / nv), q = lerp3(b, c, j / nv);
      const p2 = P(p[0], p[1], p[2]), q2 = P(q[0], q[1], q[2]);
      ctx.moveTo(p2[0], p2[1]); ctx.lineTo(q2[0], q2[1]);
    }
    ctx.stroke();
  }

  function bar(ctx, a, b) {
    const p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 7.5 * p[2];
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5 * p[2];
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
  }

  // Each goal is drawn in two halves so players can stand "inside" it:
  // the far half before them, the near half after them.
  function drawGoal(ctx, gx, d, near) {
    const y0 = GOAL.y0, y1 = GOAL.y1, h = GOAL.h, hb = h * 0.72, bx = gx + d * GOAL.depth;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    if (!near) {
      netQuad(ctx, [bx, y0, 0], [bx, y1, 0], [bx, y1, hb], [bx, y0, hb], 12, 5);
      netQuad(ctx, [gx, y0, 0], [bx, y0, 0], [bx, y0, hb], [gx, y0, h], 4, 5);
      netQuad(ctx, [gx, y0, h], [gx, y1, h], [bx, y1, hb], [bx, y0, hb], 12, 3);
      bar(ctx, [gx, y0, 0], [gx, y0, h]);
    } else {
      netQuad(ctx, [gx, y1, 0], [bx, y1, 0], [bx, y1, hb], [gx, y1, h], 4, 5);
      bar(ctx, [gx, y0, h], [gx, y1, h]);
      bar(ctx, [gx, y1, 0], [gx, y1, h]);
    }
  }

  // --------------------------------------------------------------- players

  function drawHead(ctx, slug, cx, cy, h) {
    const img = FS.assets.heads[slug];
    if (img) {
      const w = h * img.width / img.height;
      ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
      return;
    }
    // Stand-in when a head picture is missing.
    ctx.fillStyle = '#f0c08a'; ctx.strokeStyle = INK; ctx.lineWidth = h * 0.05;
    ctx.beginPath(); ctx.arc(cx, cy, h * 0.42, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c3b1e';
    ctx.beginPath(); ctx.arc(cx, cy - h * 0.08, h * 0.43, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx - h * 0.14, cy, h * 0.045, 0, 7); ctx.arc(cx + h * 0.14, cy, h * 0.045, 0, 7); ctx.fill();
  }
  R.drawHead = drawHead;

  function leg(ctx, hipX, swing, kicking, run, side, skin, sock) {
    const hipY = -25;
    let fx = hipX + side * swing * 11, fy = -Math.max(0, -swing) * 6 * run;
    if (kicking) { fx = hipX + side * 16; fy = -9; }
    const kx = (hipX + fx) / 2 + side * 2.5 * run, ky = (hipY + fy) / 2 - 1;
    ctx.strokeStyle = INK; ctx.lineWidth = 8.5;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy - 2); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = sock;
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy - 2); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(fx + side * 2.5, fy - 1.5, 6.2, 3.6, 0, 0, 7); ctx.fill();
  }

  function arm(ctx, shX, swing, up, side, shirt, skin, glove) {
    const shY = -42;
    let hx, hy;
    if (up) { hx = shX * 1.8; hy = -66; }
    else { hx = shX + side * swing * 9; hy = -29 - Math.abs(swing) * 3; }
    const mx = (shX + hx) / 2, my = (shY + hy) / 2;
    ctx.strokeStyle = INK; ctx.lineWidth = 7.5;
    ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = shirt; ctx.lineWidth = 4.8;
    ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(mx, my); ctx.stroke();
    ctx.strokeStyle = skin;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = glove || skin; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(hx, hy, glove ? 4.4 : 3.2, 0, 7); ctx.fill(); ctx.stroke();
  }

  function drawPlayer(ctx, p, G) {
    const pr = P(p.x, p.y, 0), sx = pr[0], sy = pr[1], s = pr[2];
    if (sx < -90 || sx > VW + 90) return;
    const kit = FS.TEAMS[p.team].kit;
    const skin = p.info.skin || kit.skin;
    const shirt = p.gk ? kit.keeper : kit.shirt;
    const stripe = p.gk ? null : kit.stripe;
    const run = Math.min(1, Math.hypot(p.vx, p.vy) / 140);
    const side = p.side || 1;
    const sw = Math.sin(p.phase) * run;
    let z = p.z || 0;
    if (p.celebrate) z += Math.abs(Math.sin(R.t * 9 + p.idx * 1.7)) * 16;

    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath(); ctx.ellipse(sx, sy, 16 * s, 5.5 * s, 0, 0, 7); ctx.fill();
    if (p === G.ctrl) {
      ctx.strokeStyle = YELLOW; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(sx, sy, 21 * s, 8 * s, 0, 0, 7); ctx.stroke();
    }

    ctx.save();
    ctx.translate(sx, sy - z * s);
    ctx.scale(s, s);
    if (p.stun > 0 && p.down) { ctx.translate(0, -7); ctx.rotate(-side * 1.45); }
    else if (p.slide > 0) { ctx.translate(0, -5); ctx.rotate(-side * 1.05); }
    else if (p.dive > 0) { ctx.translate(0, -34); ctx.rotate(p.diveDir * side * 1.2); ctx.translate(0, 34); }
    else if (p.stun > 0) ctx.rotate(Math.sin(R.t * 30) * 0.1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    const armsUp = p.celebrate || p.dive > 0 || (p.gk && G.ball.owner === p);
    const glove = p.gk ? '#ffffff' : null;

    arm(ctx, -9 * side, sw, armsUp, side, shirt, skin, glove);                 // far arm
    leg(ctx, -3.5 * side, -sw, false, run, side, skin, kit.socks);             // far leg
    leg(ctx, 3.5 * side, sw, p.kickAnim > 0, run, side, skin, kit.socks);      // near leg

    // Shorts and shirt.
    ctx.fillStyle = kit.shorts; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-9.5, -30, 19, 10.5, 3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-10.5, -48, 21, 21, 6);
    ctx.fillStyle = shirt; ctx.fill();
    if (stripe) {
      ctx.save(); ctx.clip();
      ctx.fillStyle = stripe;
      ctx.fillRect(-8.2, -49, 3.4, 23); ctx.fillRect(-1.7, -49, 3.4, 23); ctx.fillRect(4.8, -49, 3.4, 23);
      ctx.restore();
      ctx.beginPath(); ctx.roundRect(-10.5, -48, 21, 21, 6);
    }
    ctx.stroke();

    arm(ctx, 9 * side, -sw, armsUp, side, shirt, skin, glove);                 // near arm

    // The head: big, and it nods as he runs.
    const bob = Math.abs(Math.sin(p.phase)) * 1.6 * run;
    ctx.save();
    ctx.translate(side * 1.5, -66 + bob);
    ctx.rotate(side * 0.07 * run);
    drawHead(ctx, p.info.head, 0, 0, 46);
    ctx.restore();
    ctx.restore();

    if (p === G.ctrl) {
      const top = sy - (z + 96) * s - Math.abs(Math.sin(R.t * 6)) * 4;
      ctx.fillStyle = YELLOW; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx - 7, top - 10); ctx.lineTo(sx + 7, top - 10); ctx.lineTo(sx, top); ctx.closePath();
      ctx.fill(); ctx.stroke();
      text(ctx, p.info.tag, sx, top - 30, 2, '#ffffff', { align: 'center', outline: INK });
      if (p.charging) {
        ctx.fillStyle = INK; ctx.fillRect(sx - 23, sy + 11, 46, 8);
        ctx.fillStyle = p.charge > 0.75 ? '#fa5252' : YELLOW;
        ctx.fillRect(sx - 21, sy + 13, 42 * p.charge, 4);
      }
    }
  }

  function drawBall(ctx, b) {
    const g = P(b.x, b.y, 0), p = P(b.x, b.y, b.z + 7.5), r = 7.5 * p[2];
    const sh = Math.max(0.35, 1 - b.z / 220);
    ctx.fillStyle = 'rgba(0,0,0,' + (0.3 * sh).toFixed(3) + ')';
    ctx.beginPath(); ctx.ellipse(g[0], g[1], r * 1.1 * sh, r * 0.45 * sh, 0, 0, 7); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.clip();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(p[0] + Math.cos(b.spin) * r * 0.2, p[1] + Math.sin(b.spin) * r * 0.2, r * 0.34, 0, 7); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const a = b.spin + i * Math.PI / 2 + 0.6;
      ctx.beginPath(); ctx.arc(p[0] + Math.cos(a) * r * 0.98, p[1] + Math.sin(a) * r * 0.98, r * 0.3, 0, 7); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.stroke();
  }

  // ------------------------------------------------------------------- HUD

  function drawScoreboard(ctx, G) {
    const x0 = VW / 2 - 190, y0 = 10;
    panel(ctx, x0, y0, 380, 38, 8, 'rgba(15,18,32,0.88)');
    panel(ctx, x0 + 280, y0, 100, 38, 8, 'rgba(255,212,59,0.95)');
    const kh = FS.TEAMS[0].kit, ka = FS.TEAMS[1].kit;
    ctx.fillStyle = kh.shirt; ctx.fillRect(x0 + 12, y0 + 9, 7, 20);
    ctx.fillStyle = kh.stripe || kh.shorts; ctx.fillRect(x0 + 19, y0 + 9, 7, 20);
    text(ctx, FS.TEAMS[0].short, x0 + 36, y0 + 9, 3, '#ffffff');
    text(ctx, String(G.score[0]), x0 + 128, y0 + 9, 3, YELLOW, { align: 'right' });
    text(ctx, '-', x0 + 140, y0 + 9, 3, '#ffffff', { align: 'center' });
    text(ctx, String(G.score[1]), x0 + 152, y0 + 9, 3, YELLOW);
    text(ctx, FS.TEAMS[1].short, x0 + 192, y0 + 9, 3, '#ffffff');
    ctx.fillStyle = ka.shirt; ctx.fillRect(x0 + 255, y0 + 9, 7, 20);
    ctx.fillStyle = ka.shorts; ctx.fillRect(x0 + 262, y0 + 9, 7, 20);
    const c = G.matchClock();
    const mm = (c.min < 10 ? '0' : '') + c.min, ss = (c.sec < 10 ? '0' : '') + c.sec;
    text(ctx, mm + ':' + ss, x0 + 330, y0 + 9, 3, INK, { align: 'center' });
  }

  function drawNamePlate(ctx, G) {
    const p = G.ball.owner || G.ctrl;
    if (!p) return;
    const kit = FS.TEAMS[p.team].kit;
    const w = FS.textWidth(p.info.name, 2) + 44;
    panel(ctx, 14, VH - 36, w, 26, 6, 'rgba(15,18,32,0.82)');
    ctx.fillStyle = p.gk ? kit.keeper : kit.shirt; ctx.fillRect(22, VH - 30, 6, 14);
    ctx.fillStyle = p.gk ? kit.keeper : (kit.stripe || kit.shorts); ctx.fillRect(28, VH - 30, 6, 14);
    text(ctx, p.info.name, 42, VH - 30, 2, '#ffffff');
  }

  const RESTART_LABEL = { kickoff: 'KICK-OFF', throwin: 'THROW-IN', corner: 'CORNER', goalkick: 'GOAL KICK' };

  function drawMessages(ctx, G) {
    if (G.mode === 'restart') {
      text(ctx, RESTART_LABEL[G.restart.type], VW / 2, 92, 4, '#ffffff', { align: 'center', outline: INK });
    } else if (G.mode === 'goal') {
      const info = G.goalInfo;
      const k = 1 + 0.12 * Math.sin(R.t * 12);
      ctx.save();
      ctx.translate(VW / 2, 120); ctx.scale(k, k);
      text(ctx, 'GOAL!', 6, -43, 14, INK, { align: 'center' });
      text(ctx, 'GOAL!', 0, -49, 14, YELLOW, { align: 'center', outline: INK, outlineWidth: 4 });
      ctx.restore();
      if (info.scorer) {
        const line = info.own ? 'OWN GOAL' : info.scorer.info.name;
        const w = FS.textWidth(line, 3) + 36;
        panel(ctx, VW / 2 - w / 2, 196, w, 37, 8, 'rgba(15,18,32,0.88)');
        text(ctx, line, VW / 2, 204, 3, '#ffffff', { align: 'center' });
      }
    } else if (G.mode === 'break') {
      ctx.fillStyle = 'rgba(8,10,22,0.74)';
      ctx.fillRect(0, 0, VW, VH);
      const full = G.breakType === 'full';
      text(ctx, full ? 'FULL TIME' : 'HALF-TIME', VW / 2, 120, 8, '#ffffff', { align: 'center', shadow: INK });
      text(ctx, FS.TEAMS[0].name + '  ' + G.score[0] + ' - ' + G.score[1] + '  ' + FS.TEAMS[1].name, VW / 2, 215, 4, YELLOW, { align: 'center', shadow: INK });
      if (full) {
        const d = G.score[0] - G.score[1];
        const champs = !G.demo && d > 0 && R.lastLevel;
        const line = G.demo ? 'DEMO MATCH' : champs ? 'CHAMPIONS!' : d > 0 ? 'YOU WIN!' : d < 0 ? 'YOU LOSE' : "IT'S A DRAW";
        text(ctx, line, VW / 2, 290, 6, d > 0 ? '#69db7c' : '#ffffff', { align: 'center', shadow: INK });
        const press = R.nextLevel ? 'PRESS SPACE FOR ' + R.nextLevel : 'PRESS SPACE';
        if (Math.sin(R.t * 5) > -0.3) text(ctx, press, VW / 2, 400, 3, '#ffffff', { align: 'center', shadow: INK });
      } else {
        text(ctx, 'TEAMS CHANGE ENDS', VW / 2, 290, 3, '#ffffff', { align: 'center', shadow: INK });
      }
    }
  }

  // -------------------------------------------------------------- confetti

  const CONF_COL = ['#ffd43b', '#fa5252', '#4dabf7', '#69db7c', '#ffffff', '#f783ac'];

  R.onGoal = function () {
    R.excite = 1;
    for (let i = 0; i < 150; i++) {
      R.confetti.push({
        x: Math.random() * VW, y: -Math.random() * 260, vy: 90 + Math.random() * 130,
        w: 4 + Math.random() * 5, a: Math.random() * 6, va: 3 + Math.random() * 6,
        c: CONF_COL[i % CONF_COL.length]
      });
    }
  };

  function drawConfetti(ctx, dt) {
    for (let i = R.confetti.length - 1; i >= 0; i--) {
      const c = R.confetti[i];
      c.y += c.vy * dt; c.a += c.va * dt; c.x += Math.sin(c.a) * 40 * dt;
      if (c.y > VH + 10) { R.confetti.splice(i, 1); continue; }
      ctx.fillStyle = c.c;
      ctx.fillRect(c.x, c.y, c.w, c.w * (0.35 + 0.65 * Math.abs(Math.cos(c.a))));
    }
  }

  // ----------------------------------------------------------------- match

  R.drawMatch = function (ctx, dt, G) {
    R.t += dt;
    R.excite = Math.max(0, R.excite - dt * 0.28);
    R.updateCamera(dt, G);

    drawStands(ctx);
    drawPitch(ctx);
    drawBoards(ctx);

    const items = [];
    for (const p of G.players) items.push({ y: p.y, p: p });
    items.push({ y: G.ball.y + 0.1, ball: true });
    items.push({ y: GOAL.y0 - 0.5, goal: [0, -1, false] }, { y: GOAL.y1 + 0.5, goal: [0, -1, true] });
    items.push({ y: GOAL.y0 - 0.5, goal: [L, 1, false] }, { y: GOAL.y1 + 0.5, goal: [L, 1, true] });
    items.sort(function (a, b) { return a.y - b.y; });
    for (const it of items) {
      if (it.p) drawPlayer(ctx, it.p, G);
      else if (it.ball) drawBall(ctx, G.ball);
      else drawGoal(ctx, it.goal[0], it.goal[1], it.goal[2]);
    }

    drawConfetti(ctx, dt);
    drawScoreboard(ctx, G);
    if (G.mode !== 'break') drawNamePlate(ctx, G);
    drawMessages(ctx, G);

    if (R.hintTime > 0 && G.mode !== 'break') {
      R.hintTime -= dt;
      ctx.globalAlpha = Math.min(1, R.hintTime);
      text(ctx, 'ARROWS: RUN    SPACE: PASS / SHOOT / TACKLE', VW - 16, VH - 28, 1.5, '#ffffff', { align: 'right', shadow: INK });
      ctx.globalAlpha = 1;
    }
  };

  R.drawPause = function (ctx) {
    ctx.fillStyle = 'rgba(8,10,22,0.62)';
    ctx.fillRect(0, 0, VW, VH);
    text(ctx, 'PAUSED', VW / 2, 200, 9, '#ffffff', { align: 'center', shadow: INK });
    text(ctx, 'P: BACK TO THE MATCH     Q: QUIT TO TITLE', VW / 2, 300, 2, YELLOW, { align: 'center', shadow: INK });
  };

  // ----------------------------------------------------------------- title

  R.drawTitle = function (ctx, dt, S) {
    const stage = FS.STAGES[S.stage];
    R.t += dt;
    const img = FS.assets.title;
    if (img) ctx.drawImage(img, 0, 0, VW, VH);
    else { ctx.fillStyle = '#17306b'; ctx.fillRect(0, 0, VW, VH); }
    let g = ctx.createLinearGradient(0, 0, 0, 230);
    g.addColorStop(0, 'rgba(6,10,30,0.85)'); g.addColorStop(1, 'rgba(6,10,30,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, 230);
    g = ctx.createLinearGradient(0, 395, 0, VH);
    g.addColorStop(0, 'rgba(6,10,30,0)'); g.addColorStop(0.35, 'rgba(6,10,30,0.82)'); g.addColorStop(1, 'rgba(6,10,30,0.92)');
    ctx.fillStyle = g; ctx.fillRect(0, 395, VW, VH - 395);

    const wob = Math.sin(R.t * 2) * 3;
    text(ctx, 'FRISOCCER', VW / 2 + 5, 34 + wob + 6, 13, '#0b1030', { align: 'center' });
    text(ctx, 'FRISOCCER', VW / 2, 34 + wob, 13, YELLOW, { align: 'center', outline: INK, outlineWidth: 4 });
    text(ctx, 'THE OLD GANG IS BACK ON THE PITCH', VW / 2, 146, 2.5, '#ffffff', { align: 'center', shadow: INK });

    if (Math.sin(R.t * 5) > -0.3) text(ctx, 'PRESS SPACE TO START', VW / 2, 420, 3.5, '#ffffff', { align: 'center', shadow: INK });
    text(ctx, stage.label + ': ' + stage.name, VW / 2 - 24, 461, 2.5, YELLOW, { align: 'right', shadow: INK });
    text(ctx, 'DIFFICULTY  < ' + FS.DIFFICULTIES[S.diff].name + ' >', VW / 2 + 24, 461, 2.5, YELLOW, { shadow: INK });
    text(ctx, 'UP / DOWN: LEVEL', VW / 2 - 24, 485, 1.5, '#dfe6ff', { align: 'right' });
    text(ctx, 'LEFT / RIGHT: DIFFICULTY', VW / 2 + 24, 485, 1.5, '#dfe6ff');
    text(ctx, 'IN THE MATCH    ARROWS: RUN    SPACE: PASS, SHOOT, TACKLE    P: PAUSE    M: SOUND', VW / 2, 512, 1.5, '#dfe6ff', { align: 'center' });
    text(ctx, 'V' + FS.VERSION, VW - 12, VH - 18, 1.5, 'rgba(255,255,255,0.6)', { align: 'right' });
  };

  // --------------------------------------------------------------- line-up

  function lineupRow(ctx, team, cy, tagCol) {
    const players = FS.TEAMS[team].players;
    const cell = 124, x0 = VW / 2 - cell * 3;
    players.forEach(function (pl, i) {
      const cx = x0 + i * cell;
      const hop = Math.abs(Math.sin(R.t * 4 + i * 0.8 + team)) * 5;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 46, 30, 7, 0, 0, 7); ctx.fill();
      drawHead(ctx, pl.head, cx, cy - hop, 84);
      // Long names are drawn a little smaller so neighbours never touch.
      const fit = function (str, px) { return FS.textWidth(str, px) > cell - 8 ? px * (cell - 8) / FS.textWidth(str, px) : px; };
      if (pl.named && pl.last) {
        text(ctx, pl.first, cx, cy + 58, fit(pl.first, 1.5), '#ffffff', { align: 'center' });
        text(ctx, pl.last, cx, cy + 73, fit(pl.last, 2), tagCol, { align: 'center' });
      } else if (pl.named) {
        text(ctx, pl.name, cx, cy + 64, fit(pl.name, 2), tagCol, { align: 'center' });
      } else {
        text(ctx, pl.name, cx, cy + 62, 1.5, '#dfe6ff', { align: 'center' });
      }
    });
  }

  R.drawLineup = function (ctx, dt, S) {
    const stage = FS.STAGES[S.stage];
    R.t += dt;
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, '#12331c'); g.addColorStop(1, '#1f6b33');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i = 0; i < 8; i += 2) ctx.fillRect(i * 120, 0, 120, VH);

    text(ctx, stage.label + '  -  ' + stage.name + '  -  ' + FS.DIFFICULTIES[S.diff].name, VW / 2, 18, 2, '#b8e0c2', { align: 'center' });
    text(ctx, FS.TEAMS[0].name, VW / 2, 44, 4, '#ffffff', { align: 'center', shadow: INK });
    lineupRow(ctx, 0, 128, YELLOW);
    text(ctx, 'VS', VW / 2, 236, 5, YELLOW, { align: 'center', shadow: INK });
    text(ctx, FS.TEAMS[1].name, VW / 2, 286, 4, '#ff922b', { align: 'center', shadow: INK });
    lineupRow(ctx, 1, 372, '#ff922b');
    if (Math.sin(R.t * 5) > -0.3) text(ctx, 'PRESS SPACE FOR KICK-OFF', VW / 2, 492, 3, '#ffffff', { align: 'center', shadow: INK });
  };
})(window.FS);
