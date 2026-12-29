// Frisoccer - start-up: loads the pictures, reads the keyboard, runs the
// game loop and switches between title, line-up and match.
(function (FS) {
  'use strict';

  const G = FS.game, R = FS.render, A = FS.audio;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const STEP = 1 / 60;

  FS.assets = { stands: null, title: null, heads: {}, backdrops: {} };
  // stage: which level (photo) is played; diff: how strong the computer is.
  const S = FS.state = { screen: 'loading', stage: 0, diff: 0, paused: false, t: 0 };

  // ---------------------------------------------------------------- assets

  function loadImage(src) {
    return new Promise(function (resolve) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };   // the game still runs without it
      img.src = src;
    });
  }

  function loadAssets() {
    const jobs = [
      loadImage('assets/stands.jpg').then(function (i) { FS.assets.stands = i; }),
      loadImage('assets/title.jpg').then(function (i) { FS.assets.title = i; })
    ];
    for (const stage of FS.STAGES) {
      jobs.push(loadImage('assets/backdrop-' + stage.key + '.jpg').then(function (i) { FS.assets.backdrops[stage.key] = i; }));
      for (const team of stage.teams) {
        for (const pl of team.players) {
          jobs.push(loadImage('assets/heads/' + pl.head + '.png').then(function (i) { FS.assets.heads[pl.head] = i; }));
        }
      }
    }
    return Promise.all(jobs);
  }

  // ---------------------------------------------------------------- canvas

  let scale = 1;
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.min(window.innerWidth / FS.VW, window.innerHeight / FS.VH);
    const cw = Math.floor(FS.VW * fit), ch = Math.floor(FS.VH * fit);
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
    canvas.width = Math.max(1, Math.round(cw * dpr));
    canvas.height = Math.max(1, Math.round(ch * dpr));
    scale = canvas.width / FS.VW;
  }
  window.addEventListener('resize', resize);
  resize();

  // -------------------------------------------------------------- keyboard

  const down = {};
  let kickPressed = false, kickReleased = false;
  const KICK = { Space: 1, KeyX: 1, Enter: 1, NumpadEnter: 1 };
  const MOVE = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1 };

  function setStage(i) {
    S.stage = (i + FS.STAGES.length) % FS.STAGES.length;
    FS.TEAMS = FS.STAGES[S.stage].teams;
    R.stage = FS.STAGES[S.stage];
  }
  setStage(0);

  function toLineup() { S.screen = 'lineup'; S.t = 0; A.jingle(); }

  // After a match: on to the next level if you won, otherwise the title screen.
  function wonAndMoreToPlay() {
    return !G.demo && G.score[0] > G.score[1] && S.stage < FS.STAGES.length - 1;
  }

  function startMatch(demo) {
    FS.TEAMS = FS.STAGES[S.stage].teams;
    G.reset(S.diff, demo);
    R.resetCamera();
    R.confetti.length = 0;
    R.hintTime = demo ? 0 : 14;
    S.screen = 'match';
    S.paused = false;
    S.t = 0;
  }
  FS.startMatch = startMatch;

  function toTitle() {
    S.screen = 'title';
    S.paused = false;
    S.t = 0;
    A.base = 0.03;
    A.crowd(0.03, 0.8);
  }

  window.addEventListener('keydown', function (e) {
    if (KICK[e.code] || MOVE[e.code]) e.preventDefault();
    if (e.repeat) return;
    A.init();
    down[e.code] = true;
    const kick = !!KICK[e.code];
    if (kick) kickPressed = true;

    if (e.code === 'KeyM') { A.setMuted(!A.muted); return; }
    if (e.code === 'KeyF') {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (canvas.requestFullscreen) canvas.requestFullscreen();
      return;
    }

    if (S.screen === 'title') {
      const nd = FS.DIFFICULTIES.length;
      if (e.code === 'ArrowLeft') S.diff = (S.diff + nd - 1) % nd;
      else if (e.code === 'ArrowRight') S.diff = (S.diff + 1) % nd;
      else if (e.code === 'ArrowUp') setStage(S.stage - 1);
      else if (e.code === 'ArrowDown') setStage(S.stage + 1);
      else if (kick) toLineup();
    } else if (S.screen === 'lineup') {
      if (kick && S.t > 0.4) { startMatch(false); kickPressed = false; }
    } else if (S.screen === 'match') {
      if (e.code === 'KeyP' || e.code === 'Escape') S.paused = !S.paused;
      else if (S.paused && e.code === 'KeyQ') toTitle();
      else if (kick && G.mode === 'break' && G.breakType === 'full' && G.timer0 > 1.5) {
        if (wonAndMoreToPlay()) { setStage(S.stage + 1); toLineup(); }
        else toTitle();
      }
    }
  });

  window.addEventListener('keyup', function (e) {
    down[e.code] = false;
    if (KICK[e.code]) kickReleased = true;
  });

  window.addEventListener('blur', function () {
    for (const k in down) down[k] = false;
    if (S.screen === 'match' && G.mode !== 'break') S.paused = true;
  });

  function readInput() {
    const kickHeld = !!(down.Space || down.KeyX || down.Enter || down.NumpadEnter);
    const inp = {
      x: (down.ArrowRight || down.KeyD ? 1 : 0) - (down.ArrowLeft || down.KeyA ? 1 : 0),
      y: (down.ArrowDown || down.KeyS ? 1 : 0) - (down.ArrowUp || down.KeyW ? 1 : 0),
      kickPressed: kickPressed, kickHeld: kickHeld, kickReleased: kickReleased
    };
    kickPressed = false; kickReleased = false;
    return inp;
  }

  // ----------------------------------------------------------------- sound

  function playEvents() {
    for (const e of G.events) {
      switch (e.type) {
        case 'kick': A.kick(e.data.power); break;
        case 'bounce': A.bounce(); break;
        case 'post': A.post(); A.ooh(); break;
        case 'tackle': A.tackle(); break;
        case 'slide': A.slide(); break;
        case 'parry': A.catchBall(); A.ooh(); break;
        case 'catch': A.catchBall(); if (e.data.shot) A.ooh(); break;
        case 'out': A.whistle(false); break;
        case 'whistle': A.whistle(e.data.long); break;
        case 'goal': A.goal(); R.onGoal(); break;
      }
    }
    G.events.length = 0;
  }

  let crowdTick = 0;
  function updateCrowd(dt) {
    crowdTick -= dt;
    if (crowdTick > 0 || G.mode === 'goal') return;
    crowdTick = 0.3;
    // The crowd gets louder as the ball nears either goal.
    const near = 1 - Math.min(1, Math.min(G.ball.x, FS.L - G.ball.x) / 600);
    A.base = 0.09 + 0.1 * near;
    A.crowd(A.base, 0.4);
  }

  // ------------------------------------------------------------------ loop

  let last = 0, acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    S.t += dt;

    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    if (S.screen === 'loading') {
      ctx.fillStyle = '#0b1030'; ctx.fillRect(0, 0, FS.VW, FS.VH);
      FS.drawText(ctx, 'LOADING...', FS.VW / 2, FS.VH / 2 - 10, 3, '#ffffff', { align: 'center' });
    } else if (S.screen === 'title') {
      R.drawTitle(ctx, dt, S);
    } else if (S.screen === 'lineup') {
      R.drawLineup(ctx, dt, S);
    } else if (S.screen === 'match') {
      if (!S.paused) {
        acc = Math.min(acc + dt, 0.25);
        let inp = readInput();
        while (acc >= STEP) {
          G.update(STEP, inp);
          // A key press counts once, even if several steps run this frame.
          inp = { x: inp.x, y: inp.y, kickPressed: false, kickHeld: inp.kickHeld, kickReleased: false };
          acc -= STEP;
        }
        G.timer0 = G.mode === 'break' && G.breakType === 'full' ? (G.timer0 || 0) + dt : 0;
        playEvents();
        updateCrowd(dt);
      }
      R.nextLevel = wonAndMoreToPlay() ? FS.STAGES[S.stage + 1].label : null;
      R.lastLevel = S.stage === FS.STAGES.length - 1;
      R.drawMatch(ctx, S.paused ? 0 : dt, G);
      if (S.paused) R.drawPause(ctx);
    }
    requestAnimationFrame(frame);
  }

  loadAssets().then(function () {
    S.screen = 'title';
    // "?level=2" preselects a level; "?demo" starts a match the computer plays against itself.
    const lv = /[?&]level=(\d+)/.exec(location.search);
    if (lv) setStage(Math.min(FS.STAGES.length, Math.max(1, +lv[1])) - 1);
    if (/[?&]demo\b/.test(location.search)) startMatch(true);
  });
  requestAnimationFrame(frame);
})(window.FS);
