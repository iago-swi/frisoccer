// Frisoccer · Cup Final '83 — Entry Point, Two-Level UI, & 45-Character Naming Drawer

(function (NS) {
  'use strict';

  const {
    AssetStore,
    GameRenderer,
    SoundEngine,
    FrisoccerGame,
    getCastForLevel,
    saveCharacterOverride,
    resetSquadOverrides,
  } = NS;

  const versionMeta = document.querySelector('meta[name="version"]');
  const version = (versionMeta && versionMeta.content) || '1.1.0';

  const canvas = document.getElementById('gameCanvas');
  const assets = new AssetStore();
  const sound = new SoundEngine();
  const renderer = new GameRenderer(canvas, assets, version);

  const ui = {
    btnHomeLogo: document.getElementById('btnHomeLogo'),
    btnLevel: document.getElementById('btnLevel'),
    btnF1: document.getElementById('btnF1'),
    btnF3: document.getElementById('btnF3'),
    btnShuffle: document.getElementById('btnShuffle'),
    btnF5: document.getElementById('btnF5'),
    btnF7: document.getElementById('btnF7'),
    btnStart: document.getElementById('btnStart'),
    btnDemo: document.getElementById('btnDemo'),
    btnRoster: document.getElementById('btnRoster'),
    btnBezel: document.getElementById('btnBezel'),
    btnMute: document.getElementById('btnMute'),
    swatchHome: document.getElementById('swatchHome'),
    swatchAway: document.getElementById('swatchAway'),
    labelLevel: document.getElementById('labelLevel'),
    labelF1: document.getElementById('labelF1'),
    labelF3: document.getElementById('labelF3'),
    labelF5: document.getElementById('labelF5'),
    labelF7: document.getElementById('labelF7'),
    labelStart: document.getElementById('labelStart'),
    monitorFrame: document.getElementById('monitorFrame'),
    rosterDrawer: document.getElementById('rosterDrawer'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),
    btnCloseRoster: document.getElementById('btnCloseRoster'),
    btnDoneRoster: document.getElementById('btnDoneRoster'),
    btnResetRoster: document.getElementById('btnResetRoster'),
    tabLevel1: document.getElementById('tabLevel1'),
    tabLevel2: document.getElementById('tabLevel2'),
    rosterList: document.getElementById('rosterList'),
  };

  let drawerTabLevel = 1;
  const game = new FrisoccerGame(renderer, sound, syncUi);

  function syncUi() {
    ui.labelLevel.textContent = game.levelConfig.shortTitle;
    ui.swatchHome.style.background = game.homeKit.shirt;
    ui.swatchAway.style.background = game.awayKit.shirt;
    ui.labelF1.textContent = `Team 1: ${game.homeKit.name}`;
    ui.labelF3.textContent = `Team 2: ${game.awayKit.name}`;
    ui.labelF5.textContent = game.vsCpu ? `1P vs CPU (${game.cpuLevel})` : '2 Players';
    ui.labelF7.textContent = renderer.grayscale ? 'B&W TV' : 'Color TV';
    ui.btnMute.textContent = sound.muted ? 'Sound: OFF' : 'Sound: ON';

    if (game.phase === 'SPLASH') {
      ui.labelStart.textContent = 'Enter Setup';
    } else if (game.phase === 'KIT_SELECT') {
      ui.labelStart.textContent = 'Kick Off!';
    } else if (
      game.phase === 'TROPHY_CEREMONY' &&
      game.scoreHome > game.scoreAway &&
      game.currentLevel === 1
    ) {
      ui.labelStart.textContent = 'Next: Level 2!';
    } else {
      ui.labelStart.textContent = 'Restart Match';
    }
  }

  function bindBtn(el, fn) {
    if (!el) return;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      el.blur();
      fn(e);
    });
  }

  bindBtn(ui.btnHomeLogo, () => game.goToKitSelect());
  bindBtn(ui.btnLevel, () => game.toggleLevel());
  bindBtn(ui.btnF1, () => game.cycleHomeKit());
  bindBtn(ui.btnF3, () => game.cycleAwayKit());
  bindBtn(ui.btnShuffle, () => game.shuffleLineup());
  bindBtn(ui.btnF5, () => game.cycleModeAndDifficulty());
  bindBtn(ui.btnF7, () => game.toggleGrayscale());

  bindBtn(ui.btnStart, () => {
    if (game.phase === 'SPLASH') {
      sound.ensure();
      sound.menuBlip(660);
      game.goToKitSelect();
    } else if (
      game.phase === 'TROPHY_CEREMONY' &&
      game.scoreHome > game.scoreAway &&
      game.currentLevel === 1
    ) {
      game.setLevel(2, true);
    } else {
      game.startMatch(false);
    }
  });

  bindBtn(ui.btnDemo, () => game.startMatch(true));
  bindBtn(ui.btnBezel, () => ui.monitorFrame.classList.toggle('c64-border-on'));
  bindBtn(ui.btnMute, () => {
    sound.toggleMute();
    syncUi();
  });

  canvas.addEventListener('click', () => {
    if (game.phase === 'SPLASH') {
      sound.ensure();
      sound.menuBlip(660);
      game.goToKitSelect();
    } else if (game.phase === 'KIT_SELECT') {
      game.startMatch(false);
    } else if (game.isDemo) {
      game.goToKitSelect();
    }
  });

  function openRosterDrawer() {
    drawerTabLevel = game.currentLevel;
    updateTabStyles();
    renderRosterCards();
    ui.rosterDrawer.classList.remove('hidden');
    ui.rosterDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeRosterDrawer() {
    ui.rosterDrawer.classList.add('hidden');
    ui.rosterDrawer.setAttribute('aria-hidden', 'true');
    game.reloadSquads();
  }

  function updateTabStyles() {
    ui.tabLevel1.classList.toggle('active', drawerTabLevel === 1);
    ui.tabLevel2.classList.toggle('active', drawerTabLevel === 2);
  }

  ui.tabLevel1.addEventListener('click', (e) => {
    e.stopPropagation();
    drawerTabLevel = 1;
    updateTabStyles();
    renderRosterCards();
  });

  ui.tabLevel2.addEventListener('click', (e) => {
    e.stopPropagation();
    drawerTabLevel = 2;
    updateTabStyles();
    renderRosterCards();
  });

  function renderRosterCards() {
    ui.rosterList.innerHTML = '';
    const cast = getCastForLevel(drawerTabLevel);
    for (const person of cast) {
      const card = document.createElement('div');
      card.className = 'roster-card named-schoolmate';

      const headInfo = assets.getHeadForPlayer(person);
      const avatarSrc = person.customPhotoDataUrl || (headInfo.img ? headInfo.img.src : '');

      const img = document.createElement('img');
      img.className = 'roster-avatar';
      img.src = avatarSrc;
      img.alt = person.code;

      const fields = document.createElement('div');
      fields.className = 'roster-fields';

      const meta = document.createElement('div');
      meta.className = 'roster-meta';
      meta.textContent = `${person.code} • ${person.rowDesc}`;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'roster-name-input';
      input.value = person.name;
      input.placeholder = `Enter name for ${person.code}...`;
      input.addEventListener('change', () => {
        const val = input.value.trim();
        if (val) {
          saveCharacterOverride(person.code, { name: val });
          game.reloadSquads();
        }
      });

      fields.appendChild(meta);
      fields.appendChild(input);

      card.appendChild(img);
      card.appendChild(fields);
      ui.rosterList.appendChild(card);
    }
  }

  ui.btnRoster.addEventListener('click', openRosterDrawer);
  ui.btnCloseRoster.addEventListener('click', closeRosterDrawer);
  ui.btnDoneRoster.addEventListener('click', closeRosterDrawer);
  ui.drawerBackdrop.addEventListener('click', closeRosterDrawer);
  ui.btnResetRoster.addEventListener('click', () => {
    resetSquadOverrides();
    assets.customHeads = {};
    game.reloadSquads();
    renderRosterCards();
  });

  let lastTime = performance.now();

  async function boot() {
    await assets.loadAll();
    syncUi();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    const elapsed = now / 1000;

    game.update(dt);

    if (game.phase === 'SPLASH') {
      renderer.renderSplash(elapsed);
    } else if (game.phase === 'KIT_SELECT') {
      renderer.renderKitSelect(game, elapsed);
    } else {
      renderer.renderMatch(game, elapsed);
    }

    requestAnimationFrame(loop);
  }

  boot();
})((window.FRISOCCER = window.FRISOCCER || {}));
