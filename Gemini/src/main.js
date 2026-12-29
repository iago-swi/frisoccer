// Frisoccer · Cup Final '83 — Entry Point, UI Wiring, & Local Squad Customizer

(function (NS) {
  'use strict';

  const {
    AssetStore,
    GameRenderer,
    SoundEngine,
    FrisoccerGame,
    savePlayerOverride,
    resetSquadOverrides,
  } = NS;

  const versionMeta = document.querySelector('meta[name="version"]');
  const version = (versionMeta && versionMeta.content) || '1.0.0';

  const canvas = document.getElementById('gameCanvas');
  const assets = new AssetStore();
  const sound = new SoundEngine();
  const renderer = new GameRenderer(canvas, assets, version);

  const ui = {
    btnHomeLogo: document.getElementById('btnHomeLogo'),
    btnF1: document.getElementById('btnF1'),
    btnF3: document.getElementById('btnF3'),
    btnF5: document.getElementById('btnF5'),
    btnF7: document.getElementById('btnF7'),
    btnStart: document.getElementById('btnStart'),
    btnDemo: document.getElementById('btnDemo'),
    btnRoster: document.getElementById('btnRoster'),
    btnBezel: document.getElementById('btnBezel'),
    btnMute: document.getElementById('btnMute'),
    swatchHome: document.getElementById('swatchHome'),
    swatchAway: document.getElementById('swatchAway'),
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
    rosterList: document.getElementById('rosterList'),
  };

  const game = new FrisoccerGame(renderer, sound, syncUi);

  function syncUi() {
    ui.swatchHome.style.background = game.homeKit.shirt;
    ui.swatchAway.style.background = game.awayKit.shirt;
    ui.labelF1.textContent = `Team 1: ${game.homeKit.name}`;
    ui.labelF3.textContent = `Team 2: ${game.awayKit.name}`;
    ui.labelF5.textContent = game.vsCpu ? `1P vs CPU (Lvl ${game.cpuLevel})` : '2 Players (Local)';
    ui.labelF7.textContent = renderer.grayscale ? 'B&W TV' : 'Color TV';
    ui.btnMute.textContent = sound.muted ? 'Sound: OFF' : 'Sound: ON';

    if (game.phase === 'SPLASH') {
      ui.labelStart.textContent = 'Enter Setup';
    } else if (game.phase === 'KIT_SELECT') {
      ui.labelStart.textContent = 'Kick Off!';
    } else {
      ui.labelStart.textContent = 'Restart Match';
    }
  }

  ui.btnHomeLogo.addEventListener('click', () => game.goToKitSelect());
  ui.btnF1.addEventListener('click', () => game.cycleHomeKit());
  ui.btnF3.addEventListener('click', () => game.cycleAwayKit());
  ui.btnF5.addEventListener('click', () => game.cycleModeAndDifficulty());
  ui.btnF7.addEventListener('click', () => game.toggleGrayscale());

  ui.btnStart.addEventListener('click', () => {
    if (game.phase === 'SPLASH') {
      sound.ensure();
      sound.menuBlip(660);
      game.goToKitSelect();
    } else {
      game.startMatch(false);
    }
  });

  ui.btnDemo.addEventListener('click', () => {
    game.startMatch(true);
  });

  ui.btnBezel.addEventListener('click', () => {
    ui.monitorFrame.classList.toggle('c64-border-on');
  });

  ui.btnMute.addEventListener('click', () => {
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
    renderRosterCards();
    ui.rosterDrawer.classList.remove('hidden');
    ui.rosterDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeRosterDrawer() {
    ui.rosterDrawer.classList.add('hidden');
    ui.rosterDrawer.setAttribute('aria-hidden', 'true');
    game.reloadSquads();
  }

  function renderRosterCards() {
    ui.rosterList.innerHTML = '';
    const ordered = [...game.homeSquad].sort((a, b) => {
      if (a.isNamedSchoolmate !== b.isNamedSchoolmate) return a.isNamedSchoolmate ? -1 : 1;
      if (a.isCaptain !== b.isCaptain) return a.isCaptain ? -1 : 1;
      return a.number - b.number;
    });
    for (const player of ordered) {
      const card = document.createElement('div');
      card.className = `roster-card${player.isNamedSchoolmate ? ' named-schoolmate' : ''}`;

      const headInfo = assets.getHeadForPlayer(player);
      const avatarSrc = player.customPhotoDataUrl || (headInfo.img ? headInfo.img.src : '');

      const img = document.createElement('img');
      img.className = 'roster-avatar';
      img.src = avatarSrc;
      img.alt = player.name;

      const fields = document.createElement('div');
      fields.className = 'roster-fields';

      const meta = document.createElement('div');
      meta.className = 'roster-meta';
      meta.textContent = `#${player.number} • ${player.role}${
        player.isCaptain ? ' • CAPTAIN' : ''
      }${player.isNamedSchoolmate ? ' • CLASSMATE' : ' • GENERIC SLOT'}`;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'roster-name-input';
      input.value = player.name;
      input.placeholder = 'Enter display name...';
      input.addEventListener('change', () => {
        const val = input.value.trim();
        if (val) {
          savePlayerOverride(player.id, { name: val });
          game.reloadSquads();
        }
      });

      fields.appendChild(meta);
      fields.appendChild(input);

      const uploadLabel = document.createElement('label');
      uploadLabel.className = 'photo-upload-label';
      uploadLabel.textContent = 'Upload Photo';

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const croppedDataUrl = await cropUploadedHeadPhoto(file);
        img.src = croppedDataUrl;
        savePlayerOverride(player.id, { customPhotoDataUrl: croppedDataUrl });
        assets.setCustomHead(player.id, croppedDataUrl);
        game.reloadSquads();
      });

      uploadLabel.appendChild(fileInput);
      card.appendChild(img);
      card.appendChild(fields);
      card.appendChild(uploadLabel);
      ui.rosterList.appendChild(card);
    }
  }

  function cropUploadedHeadPhoto(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const size = 256;
          const c = document.createElement('canvas');
          c.width = size;
          c.height = size;
          const cctx = c.getContext('2d');
          const minSide = Math.min(img.naturalWidth, img.naturalHeight);
          const sx = (img.naturalWidth - minSide) * 0.5;
          const sy = (img.naturalHeight - minSide) * 0.35;
          cctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(c.toDataURL('image/png'));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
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
