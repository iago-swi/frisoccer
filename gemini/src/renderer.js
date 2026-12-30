// Frisoccer · Cup Final '83 — Two-Level C64-Inspired Modern Cartoon Renderer
// Supports Level 1 (École du Botzet, B01–B25) and Level 2 (Collège St-Michel, S01–S20).

(function (NS) {
  'use strict';

  const PITCH = {
    halfLength: 1120,
    topY: 168,
    bottomY: 682,
    standHeight: 118,
    hoardingHeight: 28,
    flare: 0.215,
    goalZMin: 0.33,
    goalZMax: 0.67,
    goalHeight: 96,
    goalDepth: 78,
  };

  const HEAD_FILES = {
    trophy_lady: 'assets/heads/trophy_lady.png',
  };
  for (let i = 1; i <= 25; i++) {
    const k = `b${String(i).padStart(2, '0')}`;
    HEAD_FILES[k] = `assets/heads/${k}.png`;
  }
  for (let i = 1; i <= 20; i++) {
    const k = `s${String(i).padStart(2, '0')}`;
    HEAD_FILES[k] = `assets/heads/${k}.png`;
  }

  class AssetStore {
    constructor() {
      this.images = {};
      this.customHeads = {};
      this.loaded = false;
    }

    async loadAll() {
      const entries = [
        ['title_bg', 'assets/title_bg.jpg'],
        ['crowd_strip', 'assets/crowd_strip.jpg'],
        ['stand_botzet', 'assets/stand_botzet.jpg'],
        ['stand_stmichel', 'assets/stand_stmichel.jpg'],
        ['gold_trophy', 'assets/gold_trophy.png'],
        ...Object.entries(HEAD_FILES),
      ];

      await Promise.all(
        entries.map(
          ([key, src]) =>
            new Promise((resolve) => {
              const img = new Image();
              img.onload = () => {
                this.images[key] = img;
                resolve();
              };
              img.onerror = () => resolve();
              img.src = src;
            })
        )
      );
      this.loaded = true;
    }

    setCustomHead(playerId, dataUrl) {
      if (!dataUrl) {
        delete this.customHeads[playerId];
        return;
      }
      const img = new Image();
      img.src = dataUrl;
      this.customHeads[playerId] = img;
    }

    getHeadForPlayer(player) {
      if (player.customPhotoDataUrl) {
        if (
          !this.customHeads[player.id] ||
          this.customHeads[player.id].src !== player.customPhotoDataUrl
        ) {
          this.setCustomHead(player.id, player.customPhotoDataUrl);
        }
        const custom = this.customHeads[player.id];
        if (custom && custom.complete && custom.naturalWidth > 0) {
          return { img: custom, isCustomPhoto: true };
        }
      }
      return { img: this.images[player.headKey] || this.images.b01, isCustomPhoto: false };
    }
  }

  class GameRenderer {
    constructor(canvas, assets, version = '1.1.0') {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.assets = assets;
      this.version = version;
      this.width = 1280;
      this.height = 720;
      this.grayscale = false;
      this.showAllNames = true;
      this.confetti = [];
    }

    project(wx, wz, wh = 0, camX = 0) {
      const perspFactor = 1 + PITCH.flare * (wz - 0.5) * 2;
      const worldProjX = wx * perspFactor;
      const sx = this.width * 0.5 + (worldProjX - camX);
      const groundY = PITCH.topY + wz * (PITCH.bottomY - PITCH.topY);
      const scale = 0.85 + 0.25 * wz;
      const sy = groundY - wh * scale;
      return { x: sx, y: sy, groundY, scale };
    }

    beginFrame() {
      const ctx = this.ctx;
      ctx.save();
      ctx.filter = this.grayscale ? 'grayscale(100%) contrast(108%)' : 'none';
    }

    endFrame() {
      this.ctx.restore();
    }

    // 1. SPLASH SCREEN
    renderSplash(time) {
      this.beginFrame();
      const ctx = this.ctx;
      const bg = this.assets.images.title_bg;
      if (bg) {
        ctx.drawImage(bg, 0, 0, this.width, this.height);
      } else {
        ctx.fillStyle = '#4B8B3B';
        ctx.fillRect(0, 0, this.width, this.height);
      }

      const grad = ctx.createLinearGradient(0, this.height - 165, 0, this.height);
      grad.addColorStop(0, 'rgba(10, 14, 24, 0)');
      grad.addColorStop(1, 'rgba(10, 14, 24, 0.90)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, this.height - 165, this.width, 165);

      ctx.textAlign = 'center';
      ctx.font = '700 18px "Chakra Petch", "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#D7E3FF';
      ctx.fillText(
        'LEVEL 1: ÉCOLE DU BOTZET   •   LEVEL 2: COLLÈGE ST-MICHEL   •   INSPIRED BY C64 INTERNATIONAL SOCCER',
        this.width * 0.5,
        this.height - 76
      );

      const pulse = 0.65 + 0.35 * Math.sin(time * 5.2);
      ctx.globalAlpha = pulse;
      ctx.font = '800 28px "Chakra Petch", "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#FFE55C';
      ctx.strokeStyle = '#14161F';
      ctx.lineWidth = 5;
      const prompt = 'PRESS FIRE (SPACE / ENTER) OR CLICK TO PLAY';
      ctx.strokeText(prompt, this.width * 0.5, this.height - 32);
      ctx.fillText(prompt, this.width * 0.5, this.height - 32);
      ctx.globalAlpha = 1;

      ctx.textAlign = 'right';
      ctx.font = '700 15px "Chakra Petch", monospace';
      ctx.fillStyle = 'rgba(230, 238, 255, 0.88)';
      ctx.fillText(`v${this.version}`, this.width - 22, this.height - 16);

      this.endFrame();
    }

    // 2. CLASSIC C64 KIT, LEVEL & DIFFICULTY SELECTION SCREEN
    renderKitSelect(state, time) {
      this.beginFrame();
      const ctx = this.ctx;
      const lvl = state.levelConfig;

      ctx.fillStyle = state.currentLevel === 1 ? '#6A9859' : '#588552';
      ctx.fillRect(0, 0, this.width, this.height);

      // Preview strip of the selected school backdrop at the very top!
      const standImg = this.assets.images[lvl.standKey] || this.assets.images.crowd_strip;
      if (standImg) {
        ctx.save();
        ctx.globalAlpha = 0.32;
        const tw = Math.round((standImg.naturalWidth / standImg.naturalHeight) * 124);
        for (let x = 0; x < this.width + tw; x += tw) {
          ctx.drawImage(standImg, x, 0, tw, 124);
        }
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(14, 20, 30, 0.52)';
      ctx.fillRect(0, 0, this.width, 124);

      ctx.textAlign = 'center';
      ctx.font = '900 42px "Chakra Petch", "Trebuchet MS", sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#151821';
      ctx.fillStyle = '#FFE55C';
      ctx.strokeText(lvl.title, this.width * 0.5, 54);
      ctx.fillText(lvl.title, this.width * 0.5, 54);

      ctx.font = '700 17px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#D7F5E4';
      ctx.fillText(lvl.subtitle, this.width * 0.5, 84);

      ctx.font = '700 15.5px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#F2F7EE';
      ctx.fillText(
        'F2: SWITCH LEVEL (1/2)   •   F1/F3: SHIRTS   •   F4: SHUFFLE CLASSMATES   •   F5: 2P / CPU 1–9   •   F7: B&W   •   SPACE: KICK OFF!',
        this.width * 0.5,
        112
      );

      const homeCaptain =
        state.homeSquad.find((p) => p.isCaptain) || state.homeSquad[5] || state.homeSquad[0];
      const awayCaptain =
        state.awaySquad.find((p) => p.isCaptain) || state.awaySquad[5] || state.awaySquad[0];

      this._drawShowcasePlayer(
        this.width * 0.33,
        546,
        1,
        homeCaptain,
        state.homeKit,
        time,
        `TEAM 1 (${state.homeKit.name.toUpperCase()})`,
        lvl.homeTeamName
      );

      this._drawSoccerBall(this.width * 0.5, 534, 30, time * 0.6, 0);

      this._drawShowcasePlayer(
        this.width * 0.67,
        546,
        -1,
        awayCaptain,
        state.awayKit,
        time + 1.1,
        `TEAM 2 (${state.awayKit.name.toUpperCase()})`,
        state.vsCpu ? `${lvl.awayTeamName} (CPU ${state.cpuLevel})` : 'PLAYER 2 (HUMAN)'
      );

      if (state.vsCpu) {
        const bx = this.width * 0.855;
        const by = 344;
        ctx.save();
        ctx.fillStyle = 'rgba(20, 24, 33, 0.84)';
        this._roundRect(bx - 74, by - 95, 148, 178, 18);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#FFE55C';
        ctx.stroke();

        ctx.font = '700 15px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#BAC8E0';
        ctx.fillText('CPU STRENGTH', bx, by - 62);

        ctx.font = '900 100px "Chakra Petch", monospace';
        ctx.fillStyle = '#FFE55C';
        ctx.fillText(String(state.cpuLevel), bx, by + 32);

        const labels = [
          '',
          'SUPER EASY',
          'EASY FUN',
          'CASUAL',
          'CLUB',
          'VARSITY',
          'PRO',
          'EXPERT',
          'MASTER',
          'C64 LEGEND',
        ];
        ctx.font = '800 15px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#8FF0A4';
        ctx.fillText(labels[state.cpuLevel] || '', bx, by + 64);
        ctx.restore();
      }

      // Lineup preview strip showing active 7v7 codes & names
      const stripY = 652;
      ctx.fillStyle = 'rgba(14, 19, 28, 0.82)';
      this._roundRect(70, stripY - 36, this.width - 140, 72, 14);
      ctx.fill();

      ctx.font = '700 14.5px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#FFE55C';
      ctx.textAlign = 'left';
      ctx.fillText(`${lvl.homeTeamName} (7):`, 92, stripY - 9);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(
        state.homeSquad.map((p) => `[${p.code}] ${p.name}`).join('  •  '),
        242,
        stripY - 9
      );

      ctx.fillStyle = '#FF9E99';
      ctx.fillText(`${lvl.awayTeamName} (7):`, 92, stripY + 18);
      ctx.fillStyle = '#DCE6F7';
      ctx.fillText(
        state.awaySquad.map((p) => `[${p.code}] ${p.name}`).join('  •  '),
        242,
        stripY + 18
      );

      ctx.textAlign = 'right';
      ctx.font = '700 13px "Chakra Petch", monospace';
      ctx.fillStyle = 'rgba(240, 246, 255, 0.75)';
      ctx.fillText(`v${this.version}`, this.width - 16, this.height - 10);

      this.endFrame();
    }

    _drawShowcasePlayer(cx, feetY, dir, player, kit, time, topLabel, subLabel) {
      const ctx = this.ctx;
      ctx.save();
      const bob = Math.sin(time * 2.6) * 2.5;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx, feetY + 6, 56, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(cx, feetY);
      ctx.scale(dir, 1);

      const outline = '#161820';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      this._drawShowcaseLeg(-22, -135, -24, -68, -24, 0, player.skinTone, kit, outline);
      this._drawShowcaseLeg(16, -135, 42, -74, 22, -14, player.skinTone, kit, outline);

      ctx.strokeStyle = outline;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(-30, -218 + bob);
      ctx.lineTo(-56, -176 + bob);
      ctx.lineTo(-30, -144 + bob);
      ctx.stroke();
      ctx.strokeStyle = player.skinTone;
      ctx.lineWidth = 14;
      ctx.stroke();

      ctx.strokeStyle = outline;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(30, -218 + bob);
      ctx.lineTo(38, -162 + bob);
      ctx.lineTo(34, -132 + bob);
      ctx.stroke();
      ctx.strokeStyle = player.skinTone;
      ctx.lineWidth = 14;
      ctx.stroke();

      ctx.fillStyle = kit.shorts;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.5;
      this._roundRect(-36, -158 + bob * 0.5, 72, 46, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kit.shirt;
      ctx.fillRect(-33, -154 + bob * 0.5, 7, 38);

      ctx.fillStyle = kit.shirt;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-44, -234 + bob);
      ctx.lineTo(44, -234 + bob);
      ctx.lineTo(54, -198 + bob);
      ctx.lineTo(36, -194 + bob);
      ctx.lineTo(35, -152 + bob);
      ctx.lineTo(-35, -152 + bob);
      ctx.lineTo(-36, -194 + bob);
      ctx.lineTo(-54, -198 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kit.collar;
      ctx.beginPath();
      ctx.moveTo(-18, -234 + bob);
      ctx.lineTo(0, -206 + bob);
      ctx.lineTo(18, -234 + bob);
      ctx.lineTo(10, -238 + bob);
      ctx.lineTo(0, -218 + bob);
      ctx.lineTo(-10, -238 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.scale(dir, 1);
      ctx.font = '800 22px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = kit.id === 'white' || kit.id === 'yellow' ? '#181C26' : '#FFFFFF';
      ctx.fillText(String(player.number), 0, -174 + bob);
      ctx.restore();

      this._drawHeadSprite(player, 0, -296 + bob * 1.15, 152);

      ctx.restore();

      ctx.textAlign = 'center';
      ctx.font = '800 21px "Chakra Petch", sans-serif';
      ctx.strokeStyle = '#151821';
      ctx.lineWidth = 5;
      ctx.fillStyle = '#FFFFFF';
      const fullLabel = `[${player.code}] ${player.name}`;
      ctx.strokeText(fullLabel, cx, feetY + 36);
      ctx.fillText(fullLabel, cx, feetY + 36);

      ctx.font = '700 15.5px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#FFE55C';
      ctx.strokeText(`${topLabel} — ${subLabel}`, cx, feetY + 59);
      ctx.fillText(`${topLabel} — ${subLabel}`, cx, feetY + 59);
    }

    _drawShowcaseLeg(hipX, hipY, kneeX, kneeY, footX, footY, skin, kit, outline) {
      const ctx = this.ctx;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();
      ctx.strokeStyle = skin;
      ctx.lineWidth = 18;
      ctx.stroke();

      ctx.strokeStyle = outline;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(footX, footY - 8);
      ctx.stroke();
      ctx.strokeStyle = kit.socks;
      ctx.lineWidth = 16;
      ctx.stroke();

      const sx = kneeX + (footX - kneeX) * 0.22;
      const sy = kneeY + (footY - kneeY) * 0.22;
      ctx.fillStyle = kit.stripe;
      ctx.fillRect(sx - 9, sy - 4, 18, 4);
      ctx.fillRect(sx - 9, sy + 3, 18, 4);

      ctx.fillStyle = '#14161D';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(footX + 8, footY - 4, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 3. MAIN MATCH & TROPHY CEREMONY RENDERER
    renderMatch(state, time) {
      this.beginFrame();
      const ctx = this.ctx;
      const camX = state.cameraX;

      this._drawTurfAndGrandstand(state, camX, time);
      this._drawPitchLines(camX);
      this._drawGoal(camX, -1, 'back', state.goalNetPulseLeft);
      this._drawGoal(camX, +1, 'back', state.goalNetPulseRight);

      const drawList = [];
      for (const p of state.players) {
        drawList.push({ wz: p.wz, type: 'player', entity: p });
      }
      if (state.phase === 'TROPHY_CEREMONY' && state.trophyLady) {
        drawList.push({ wz: state.trophyLady.wz, type: 'lady', entity: state.trophyLady });
      }
      if (state.phase !== 'TROPHY_CEREMONY') {
        drawList.push({ wz: state.ball.wz + 0.001, type: 'ball', entity: state.ball });
      }
      drawList.sort((a, b) => a.wz - b.wz);

      if (state.phase !== 'TROPHY_CEREMONY') {
        const bGround = this.project(state.ball.wx, state.ball.wz, 0, camX);
        const shadowScale = Math.max(0.35, 1 - state.ball.wh / 220);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse(
          bGround.x,
          bGround.groundY + 3,
          13 * bGround.scale * shadowScale,
          5.5 * bGround.scale * shadowScale,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      if (state.setPieceAim && state.setPieceAim.visible) {
        this._drawAimArrow(state.setPieceAim, camX, time);
      }

      for (const item of drawList) {
        if (item.type === 'player') {
          this._drawPitchPlayer(item.entity, state, camX, time);
        } else if (item.type === 'lady') {
          this._drawTrophyLady(item.entity, state, camX, time);
        } else if (item.type === 'ball') {
          const bp = this.project(item.entity.wx, item.entity.wz, item.entity.wh, camX);
          this._drawSoccerBall(
            bp.x,
            bp.y - 11 * bp.scale,
            12.5 * bp.scale,
            item.entity.spinAngle,
            item.entity.wh
          );
        }
      }

      this._drawGoal(camX, -1, 'front', state.goalNetPulseLeft);
      this._drawGoal(camX, +1, 'front', state.goalNetPulseRight);
      this._drawMatchOverlays(state, time);

      this.endFrame();
    }

    _drawTurfAndGrandstand(state, camX, time) {
      const ctx = this.ctx;
      const lvl = state.levelConfig;

      ctx.fillStyle = lvl.turfBase || '#4C8E3B';
      ctx.fillRect(0, PITCH.standHeight + PITCH.hoardingHeight, this.width, this.height);

      const numBands = 16;
      const bandW = (PITCH.halfLength * 2) / numBands;
      for (let i = 0; i < numBands; i++) {
        if (i % 2 === 0) continue;
        const wx0 = -PITCH.halfLength + i * bandW;
        const wx1 = wx0 + bandW;
        const tl = this.project(wx0, 0, 0, camX);
        const tr = this.project(wx1, 0, 0, camX);
        const br = this.project(wx1, 1, 0, camX);
        const bl = this.project(wx0, 1, 0, camX);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.groundY);
        ctx.lineTo(tr.x, tr.groundY);
        ctx.lineTo(br.x, br.groundY);
        ctx.lineTo(bl.x, bl.groundY);
        ctx.closePath();
        ctx.fill();
      }

      const standH = PITCH.standHeight;
      ctx.fillStyle = '#252B38';
      ctx.fillRect(0, 0, this.width, standH);

      const crowdImg = this.assets.images[lvl.standKey] || this.assets.images.crowd_strip;
      const cheerBounce =
        state.phase === 'GOAL_CELEBRATION' || state.phase === 'TROPHY_CEREMONY'
          ? Math.abs(Math.sin(time * 12)) * 4
          : 0;

      if (crowdImg) {
        const tileW = Math.round((crowdImg.naturalWidth / crowdImg.naturalHeight) * (standH + 8));
        let startX = ((-camX * 0.88) % tileW) - tileW;
        while (startX < this.width + tileW) {
          ctx.drawImage(crowdImg, startX, -2 - cheerBounce, tileW, standH + 6);
          startX += tileW;
        }
      }

      const tunnelCenter = this.width * 0.5 - camX;
      const tunnelHalfW = 86;
      ctx.fillStyle = lvl.turfBase || '#4C8E3B';
      ctx.fillRect(
        tunnelCenter - tunnelHalfW,
        0,
        tunnelHalfW * 2,
        standH + PITCH.hoardingHeight + 2
      );
      ctx.fillStyle = '#1C222E';
      ctx.fillRect(tunnelCenter - tunnelHalfW - 6, 0, 6, standH + PITCH.hoardingHeight);
      ctx.fillRect(tunnelCenter + tunnelHalfW, 0, 6, standH + PITCH.hoardingHeight);

      const hoardY = standH;
      const hoardH = PITCH.hoardingHeight;
      const banners = lvl.hoardings;
      const bannerW = 248;
      for (let bx = -2400; bx < 2400; bx += bannerW) {
        if (bx + bannerW > -tunnelHalfW && bx < tunnelHalfW) continue;
        const sx = this.width * 0.5 + bx - camX;
        if (sx + bannerW < -40 || sx > this.width + 40) continue;

        let drawX = sx;
        let drawW = bannerW;
        if (bx < 0 && bx + bannerW > -tunnelHalfW) {
          drawW = -tunnelHalfW - bx;
        } else if (bx < tunnelHalfW && bx + bannerW > tunnelHalfW) {
          const cut = tunnelHalfW - bx;
          drawX += cut;
          drawW -= cut;
        }
        if (drawW <= 6) continue;

        const b = banners[Math.abs(Math.floor(bx / bannerW)) % banners.length];
        ctx.save();
        ctx.beginPath();
        ctx.rect(drawX, hoardY, drawW, hoardH);
        ctx.clip();

        ctx.fillStyle = b.bg;
        ctx.fillRect(drawX, hoardY, drawW, hoardH);
        ctx.strokeStyle = '#141820';
        ctx.lineWidth = 2;
        ctx.strokeRect(drawX, hoardY, drawW, hoardH);

        ctx.font = '900 17.5px "Chakra Petch", monospace';
        ctx.fillStyle = b.fg;
        ctx.textAlign = 'center';
        ctx.fillText(b.text, sx + bannerW * 0.5, hoardY + 20);
        ctx.restore();
      }

      const boardPositions = [-1520, -900, -340, 340, 900, 1520];
      for (const bwx of boardPositions) {
        const bsx = this.width * 0.5 + bwx - camX;
        if (bsx < -140 || bsx > this.width + 140) continue;
        this._drawEmbeddedC64Scoreboard(bsx, 8, state);
      }
    }

    _drawEmbeddedC64Scoreboard(cx, topY, state) {
      const ctx = this.ctx;
      const w = 172;
      const h = 104;
      ctx.save();
      ctx.fillStyle = '#07090E';
      this._roundRect(cx - w * 0.5, topY, w, h, 6);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2B3347';
      ctx.stroke();

      ctx.font = '900 38px "Chakra Petch", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = state.homeKit.scoreText;
      ctx.fillText(String(state.scoreHome), cx - 12, topY + 42);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#CFD6E6';
      ctx.fillText('-', cx, topY + 40);

      ctx.textAlign = 'left';
      ctx.fillStyle = state.awayKit.scoreText;
      ctx.fillText(String(state.scoreAway), cx + 12, topY + 42);

      ctx.textAlign = 'center';
      ctx.font = '900 35px "Chakra Petch", monospace';
      ctx.fillStyle = '#E4EAF5';
      const clockVal = Math.max(0, Math.ceil(state.halfClock));
      ctx.fillText(String(clockVal), cx + 14, topY + 88);

      ctx.font = '800 12.5px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#FFE55C';
      ctx.fillText(`L${state.currentLevel}•H${state.half}`, cx - 54, topY + 86);
      ctx.restore();
    }

    _drawPitchLines(camX) {
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';

      const L = PITCH.halfLength;
      const tl = this.project(-L, 0, 0, camX);
      const tr = this.project(+L, 0, 0, camX);
      const br = this.project(+L, 1, 0, camX);
      const bl = this.project(-L, 1, 0, camX);

      ctx.beginPath();
      ctx.moveTo(tl.x, tl.groundY);
      ctx.lineTo(tr.x, tr.groundY);
      ctx.lineTo(br.x, br.groundY);
      ctx.lineTo(bl.x, bl.groundY);
      ctx.closePath();
      ctx.stroke();

      const midTop = this.project(0, 0, 0, camX);
      const midBot = this.project(0, 1, 0, camX);
      ctx.beginPath();
      ctx.moveTo(midTop.x, midTop.groundY);
      ctx.lineTo(midBot.x, midBot.groundY);
      ctx.stroke();

      const center = this.project(0, 0.5, 0, camX);
      ctx.beginPath();
      ctx.ellipse(center.x, center.groundY, 275, 108, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(center.x, center.groundY, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const side of [-1, +1]) {
        const goalX = side * L;
        const penX = side * (L - 310);
        const sixX = side * (L - 125);

        const p1 = this.project(goalX, 0.14, 0, camX);
        const p2 = this.project(penX, 0.14, 0, camX);
        const p3 = this.project(penX, 0.86, 0, camX);
        const p4 = this.project(goalX, 0.86, 0, camX);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.groundY);
        ctx.lineTo(p2.x, p2.groundY);
        ctx.lineTo(p3.x, p3.groundY);
        ctx.lineTo(p4.x, p4.groundY);
        ctx.stroke();

        const g1 = this.project(goalX, 0.27, 0, camX);
        const g2 = this.project(sixX, 0.27, 0, camX);
        const g3 = this.project(sixX, 0.73, 0, camX);
        const g4 = this.project(goalX, 0.73, 0, camX);
        ctx.beginPath();
        ctx.moveTo(g1.x, g1.groundY);
        ctx.lineTo(g2.x, g2.groundY);
        ctx.lineTo(g3.x, g3.groundY);
        ctx.lineTo(g4.x, g4.groundY);
        ctx.stroke();

        const spot = this.project(side * (L - 215), 0.5, 0, camX);
        ctx.beginPath();
        ctx.ellipse(spot.x, spot.groundY, 5.5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
          const t = -0.48 * Math.PI + (i / steps) * 0.96 * Math.PI;
          const awx = penX - side * Math.cos(t) * 115;
          const awz = 0.5 + Math.sin(t) * 0.21;
          const ap = this.project(awx, awz, 0, camX);
          if (i === 0) ctx.moveTo(ap.x, ap.groundY);
          else ctx.lineTo(ap.x, ap.groundY);
        }
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawGoal(camX, side, layer, netPulse = 0) {
      const ctx = this.ctx;
      const gx = side * PITCH.halfLength;
      const bx = side * (PITCH.halfLength + PITCH.goalDepth + netPulse * 18);
      const zTop = PITCH.goalZMin;
      const zBot = PITCH.goalZMax;
      const h = PITCH.goalHeight;

      const fTopG = this.project(gx, zTop, 0, camX);
      const fTopC = this.project(gx, zTop, h, camX);
      const fBotG = this.project(gx, zBot, 0, camX);
      const fBotC = this.project(gx, zBot, h, camX);

      const bTopG = this.project(bx, zTop, 0, camX);
      const bTopC = this.project(bx * 0.985, zTop, h * 0.92, camX);
      const bBotG = this.project(bx, zBot, 0, camX);
      const bBotC = this.project(bx * 0.985, zBot, h * 0.92, camX);

      ctx.save();
      if (layer === 'back') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.lineWidth = 1.6;
        const divs = 8;
        for (let i = 0; i <= divs; i++) {
          const u = i / divs;
          const topPt = this._lerpPt(bTopC, bBotC, u);
          const botPt = this._lerpPt(bTopG, bBotG, u);
          ctx.beginPath();
          ctx.moveTo(topPt.x, topPt.y);
          ctx.lineTo(botPt.x, botPt.y);
          ctx.stroke();

          const fPt = this._lerpPt(fTopC, fBotC, u);
          ctx.beginPath();
          ctx.moveTo(fPt.x, fPt.y);
          ctx.lineTo(topPt.x, topPt.y);
          ctx.stroke();
        }
        for (let j = 1; j <= 5; j++) {
          const v = j / 5;
          const lPt = this._lerpPt(bTopG, bTopC, v);
          const rPt = this._lerpPt(bBotG, bBotC, v);
          ctx.beginPath();
          ctx.moveTo(lPt.x, lPt.y);
          ctx.lineTo(rPt.x, rPt.y);
          ctx.stroke();

          const ff = this._lerpPt(fTopG, fTopC, v);
          ctx.beginPath();
          ctx.moveTo(ff.x, ff.y);
          ctx.lineTo(lPt.x, lPt.y);
          ctx.stroke();
        }

        ctx.strokeStyle = '#DCE4F0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(fTopG.x, fTopG.y);
        ctx.lineTo(fTopC.x, fTopC.y);
        ctx.lineTo(bTopC.x, bTopC.y);
        ctx.lineTo(bTopG.x, bTopG.y);
        ctx.lineTo(fTopG.x, fTopG.y);
        ctx.moveTo(bTopC.x, bTopC.y);
        ctx.lineTo(bBotC.x, bBotC.y);
        ctx.moveTo(bTopG.x, bTopG.y);
        ctx.lineTo(bBotG.x, bBotG.y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1.6;
        for (let j = 1; j <= 5; j++) {
          const v = j / 5;
          const nf = this._lerpPt(fBotG, fBotC, v);
          const nb = this._lerpPt(bBotG, bBotC, v);
          ctx.beginPath();
          ctx.moveTo(nf.x, nf.y);
          ctx.lineTo(nb.x, nb.y);
          ctx.stroke();
        }
        for (let i = 1; i < 4; i++) {
          const u = i / 4;
          const nt = this._lerpPt(fBotC, bBotC, u);
          const ng = this._lerpPt(fBotG, bBotG, u);
          ctx.beginPath();
          ctx.moveTo(nt.x, nt.y);
          ctx.lineTo(ng.x, ng.y);
          ctx.stroke();
        }

        ctx.strokeStyle = '#E6ECF5';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(fBotC.x, fBotC.y);
        ctx.lineTo(bBotC.x, bBotC.y);
        ctx.lineTo(bBotG.x, bBotG.y);
        ctx.lineTo(fBotG.x, fBotG.y);
        ctx.stroke();

        ctx.strokeStyle = '#181C26';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fTopC.x, fTopC.y);
        ctx.lineTo(fBotC.x, fBotC.y);
        ctx.lineTo(fBotG.x, fBotG.y);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    _lerpPt(a, b, t) {
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }

    _drawPitchPlayer(p, state, camX, time) {
      const ctx = this.ctx;
      const lvl = state.levelConfig;
      const proj = this.project(p.wx, p.wz, p.wh, camX);
      const groundProj = this.project(p.wx, p.wz, 0, camX);
      const s = proj.scale * (lvl.bodyScale || 1);

      const kit = p.team === 0 ? state.homeKit : state.awayKit;
      const isActive =
        state.activeHomeId === p.id ||
        (state.activeAwayHumanId && state.activeAwayHumanId === p.id);

      const isGK = p.role === 'GK';
      const shirtColor = isGK
        ? isActive
          ? '#586475'
          : '#3A424F'
        : isActive
        ? kit.shirtActive
        : kit.shirt;

      const shadowShrink = Math.max(0.45, 1 - p.wh / 160);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(
        groundProj.x,
        groundProj.groundY + 2,
        19 * s * shadowShrink,
        7 * s * shadowShrink,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      if (isActive && state.phase === 'PLAYING') {
        const pulse = 1 + 0.08 * Math.sin(time * 8);
        ctx.save();
        ctx.strokeStyle = kit.scoreText;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(
          groundProj.x,
          groundProj.groundY + 2,
          24 * s * pulse,
          9.5 * s * pulse,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.scale(s, s);

      if (p.diveTimer > 0) {
        ctx.translate(0, -24);
        ctx.rotate(p.diveDir * 1.15);
        ctx.translate(0, 24);
      }

      const facing = p.facingX >= 0 ? 1 : -1;
      ctx.scale(facing, 1);

      const speedNorm = Math.min(1, Math.hypot(p.vx, p.vz * 600) / 260);
      const stride = Math.sin(p.animPhase) * speedNorm;
      const bounce = Math.abs(Math.cos(p.animPhase)) * 3.5 * speedNorm;
      const kickSwing = p.kickTimer > 0 ? Math.sin((p.kickTimer / 0.22) * Math.PI) * 1.3 : 0;
      const celebrating =
        (state.phase === 'GOAL_CELEBRATION' && p.team === state.lastGoalTeam) ||
        (state.phase === 'TROPHY_CEREMONY' && p.liftingTrophy);

      const outline = '#161820';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const armSwing = stride * 14;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 10;
      ctx.beginPath();
      if (celebrating) {
        ctx.moveTo(-8, -46 - bounce);
        ctx.lineTo(-20, -68 - bounce);
      } else {
        ctx.moveTo(-6, -44 - bounce);
        ctx.lineTo(-6 - armSwing, -26 - bounce);
      }
      ctx.stroke();
      ctx.strokeStyle = p.skinTone;
      ctx.lineWidth = 5.5;
      ctx.stroke();

      this._drawPitchLeg(-5, -22 - bounce * 0.5, -stride * 14, p.skinTone, kit, outline, isGK);
      this._drawPitchLeg(
        5,
        -22 - bounce * 0.5,
        stride * 14 + kickSwing * 18,
        p.skinTone,
        kit,
        outline,
        isGK
      );

      ctx.fillStyle = kit.shorts;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.8;
      this._roundRect(-13, -31 - bounce * 0.6, 26, 14, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = shirtColor;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.8;
      this._roundRect(-15, -52 - bounce, 30, 24, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isGK ? '#DCE3EE' : kit.collar;
      ctx.beginPath();
      ctx.moveTo(-6, -52 - bounce);
      ctx.lineTo(0, -43 - bounce);
      ctx.lineTo(6, -52 - bounce);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = outline;
      ctx.lineWidth = 10;
      ctx.beginPath();
      if (celebrating) {
        ctx.moveTo(8, -46 - bounce);
        ctx.lineTo(20, -70 - bounce);
      } else {
        ctx.moveTo(6, -44 - bounce);
        ctx.lineTo(6 + armSwing, -26 - bounce);
      }
      ctx.stroke();
      ctx.strokeStyle = p.skinTone;
      ctx.lineWidth = 5.5;
      ctx.stroke();

      const headTilt = p.headerTimer > 0 ? 0.28 : speedNorm * 0.08;
      ctx.save();
      ctx.translate(0, -74 - bounce * 1.15);
      ctx.rotate(headTilt);
      this._drawHeadSprite(p, 0, 0, lvl.headSize || 58);
      ctx.restore();

      if (p.liftingTrophy && this.assets.images.gold_trophy) {
        ctx.save();
        ctx.scale(facing, 1);
        ctx.drawImage(this.assets.images.gold_trophy, -24, -134 - bounce, 48, 48);
        ctx.restore();
      }

      ctx.restore();

      const showTag = isActive || (this.showAllNames && state.phase === 'PLAYING');
      if (showTag) {
        ctx.save();
        const label = p.shortName || p.name;
        ctx.font = `${isActive ? '800 12.5px' : '700 11px'} "Chakra Petch", sans-serif`;
        const tw = ctx.measureText(label).width;
        const px = groundProj.x;
        const py = groundProj.groundY + 18 * proj.scale;

        ctx.fillStyle = isActive ? 'rgba(12, 16, 24, 0.88)' : 'rgba(12, 16, 24, 0.56)';
        this._roundRect(px - tw * 0.5 - 6, py - 11, tw + 12, 16, 6);
        ctx.fill();

        if (isActive) {
          ctx.strokeStyle = kit.scoreText;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = isActive ? '#FFE55C' : p.team === 0 ? '#F0F4FA' : '#FFD6D4';
        ctx.fillText(label, px, py + 1.5);
        ctx.restore();
      }
    }

    _drawPitchLeg(hipX, hipY, swingX, skin, kit, outline, isGK) {
      const ctx = this.ctx;
      const footX = hipX + swingX;
      const footY = -3 - Math.abs(swingX) * 0.18;
      const kneeX = hipX + swingX * 0.55;
      const kneeY = (hipY + footY) * 0.5;

      ctx.strokeStyle = outline;
      ctx.lineWidth = 10.5;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.stroke();
      ctx.strokeStyle = skin;
      ctx.lineWidth = 6.5;
      ctx.stroke();

      ctx.strokeStyle = outline;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.strokeStyle = isGK ? '#3A424F' : kit.socks;
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = '#12141B';
      ctx.beginPath();
      ctx.ellipse(footX + 3, footY + 1, 6.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawTrophyLady(lady, state, camX, time) {
      const ctx = this.ctx;
      const proj = this.project(lady.wx, lady.wz, 0, camX);
      const s = proj.scale;
      const bob = Math.sin(time * 4) * (lady.walking ? 2.5 : 1);

      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.scale(s, s);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const outline = '#161820';
      const isBotzetTeacher = lady.headKey === 'b25';
      // In Level 1, Teacher B25 wears her iconic green sweater & grey trousers from perso-botzet!
      // In Level 2, the classic C64 sky-blue gown presenter hands over the trophy!
      ctx.fillStyle = isBotzetTeacher ? '#5F6673' : '#9BE8FF';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-12, -32 - bob);
      ctx.lineTo(12, -32 - bob);
      ctx.lineTo(isBotzetTeacher ? 14 : 22, 0);
      ctx.lineTo(isBotzetTeacher ? -14 : -22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isBotzetTeacher ? '#2E7D32' : '#9BE8FF';
      this._roundRect(-13, -52 - bob, 26, 22, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isBotzetTeacher ? '#F0C43E' : '#151821';
      ctx.fillRect(-13, -34 - bob, 26, 5);

      ctx.strokeStyle = outline;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(11, -46 - bob);
      ctx.lineTo(24, -38 - bob);
      ctx.moveTo(-11, -46 - bob);
      ctx.lineTo(-19, -32 - bob);
      ctx.stroke();
      ctx.strokeStyle = isBotzetTeacher ? '#2E7D32' : '#F5C4A4';
      ctx.lineWidth = 5;
      ctx.stroke();

      const headImg =
        this.assets.images[lady.headKey || 'trophy_lady'] || this.assets.images.trophy_lady;
      if (headImg) {
        ctx.drawImage(headImg, -27, -100 - bob, 54, 54);
      }

      if (lady.holdingTrophy && this.assets.images.gold_trophy) {
        ctx.drawImage(this.assets.images.gold_trophy, 10, -68 - bob, 36, 36);
      }

      ctx.restore();
    }

    _drawHeadSprite(player, cx, cy, size) {
      const ctx = this.ctx;
      const { img, isCustomPhoto } = this.assets.getHeadForPlayer(player);
      if (!img) return;

      if (isCustomPhoto) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        const aspect = img.naturalWidth / img.naturalHeight;
        let dw = size * 0.92;
        let dh = size * 0.92;
        if (aspect > 1) dw *= aspect;
        else dh /= aspect;
        ctx.drawImage(img, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
        ctx.restore();
        ctx.lineWidth = Math.max(2.5, size * 0.045);
        ctx.strokeStyle = '#161820';
        ctx.stroke();
        ctx.restore();
      } else {
        const aspect = img.naturalWidth / img.naturalHeight || 1;
        const h = size;
        const w = size * aspect;
        ctx.drawImage(img, cx - w * 0.5, cy - h * 0.5, w, h);
      }
    }

    _drawSoccerBall(x, y, r, angle = 0, height = 0) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.78, '#EAEEF5');
      grad.addColorStop(1, '#B8C2D4');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#141720';
      ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#171A24';
      this._drawPentagon(0, 0, r * 0.36);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI * 0.5;
        const px = Math.cos(a) * r * 0.76;
        const py = Math.sin(a) * r * 0.76;
        ctx.beginPath();
        ctx.arc(px, py, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (height > 26) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 235, 110, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawPentagon(cx, cy, rad) {
      const ctx = this.ctx;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI * 0.5;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    _drawAimArrow(aim, camX, time) {
      const ctx = this.ctx;
      const p0 = this.project(aim.wx, aim.wz, 4, camX);
      const p1 = this.project(aim.wx + aim.dirX * 140, aim.wz + aim.dirZ * 0.22, 4, camX);
      const pulse = 0.7 + 0.3 * Math.sin(time * 9);

      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#FFE55C';
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      ctx.fillStyle = '#FFE55C';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p1.x - 16 * Math.cos(ang - 0.45), p1.y - 16 * Math.sin(ang - 0.45));
      ctx.lineTo(p1.x - 16 * Math.cos(ang + 0.45), p1.y - 16 * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawMatchOverlays(state, time) {
      const ctx = this.ctx;
      const lvl = state.levelConfig;

      const activePlayer = state.players.find((p) => p.id === state.activeHomeId);
      if (activePlayer && state.phase === 'PLAYING') {
        this._drawPlayerCard(18, this.height - 82, activePlayer, state.homeKit, 'P1 ACTIVE');
      }

      if (state.activeAwayHumanId && state.phase === 'PLAYING') {
        const p2 = state.players.find((p) => p.id === state.activeAwayHumanId);
        if (p2) {
          this._drawPlayerCard(
            this.width - 262,
            this.height - 82,
            p2,
            state.awayKit,
            'P2 ACTIVE'
          );
        }
      }

      if (state.isDemo) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '900 26px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#FFE55C';
        ctx.strokeStyle = '#141720';
        ctx.lineWidth = 5;
        const msg = 'DEMO MATCH — PRESS FIRE (SPACE) OR ESC FOR SETUP';
        ctx.strokeText(msg, this.width * 0.5, this.height - 26);
        ctx.fillText(msg, this.width * 0.5, this.height - 26);
        ctx.restore();
      }

      if (state.bannerText && state.bannerTimer > 0) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '900 34px "Chakra Petch", sans-serif';
        ctx.strokeStyle = '#141720';
        ctx.lineWidth = 7;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeText(state.bannerText, this.width * 0.5, 224);
        ctx.fillText(state.bannerText, this.width * 0.5, 224);
        ctx.restore();
      }

      if (state.phase === 'GOAL_CELEBRATION' && state.lastScorer) {
        const kit = state.lastGoalTeam === 0 ? state.homeKit : state.awayKit;
        const cx = this.width * 0.5;
        const cy = 265;
        ctx.save();
        ctx.fillStyle = 'rgba(14, 18, 28, 0.90)';
        this._roundRect(cx - 280, cy - 68, 560, 136, 20);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = kit.scoreText;
        ctx.stroke();

        this._drawHeadSprite(state.lastScorer, cx - 196, cy, 112);

        ctx.textAlign = 'left';
        ctx.font = '900 48px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#FFE55C';
        ctx.fillText('GOOOAL!!', cx - 118, cy - 8);

        ctx.font = '800 25px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(
          `#${state.lastScorer.number} ${state.lastScorer.name}`,
          cx - 118,
          cy + 28
        );

        ctx.font = '700 16px "Chakra Petch", sans-serif';
        ctx.fillStyle = kit.scoreText;
        ctx.fillText(
          state.lastGoalTeam === 0 ? lvl.homeTeamName : lvl.awayTeamName,
          cx - 118,
          cy + 54
        );
        ctx.restore();
      }

      if (state.phase === 'HALFTIME') {
        this._drawCenterPlaque(
          'HALF TIME!',
          `${state.scoreHome} - ${state.scoreAway}`,
          'SWITCHING ENDS FOR 2ND HALF (200s)...'
        );
      }

      if (state.phase === 'TROPHY_CEREMONY') {
        this._updateAndDrawConfetti(time);
        const isDraw = state.scoreHome === state.scoreAway;
        const homeWon = state.scoreHome > state.scoreAway;
        const title = isDraw
          ? `FULL TIME — DRAW (${state.scoreHome}-${state.scoreAway})`
          : homeWon
          ? `${lvl.homeTeamName} WINS LEVEL ${state.currentLevel}! (${state.scoreHome}-${state.scoreAway})`
          : `${lvl.awayTeamName} WINS! (${state.scoreHome}-${state.scoreAway})`;

        const nextPrompt =
          homeWon && state.currentLevel === 1
            ? 'PRESS FIRE (SPACE / ENTER) TO ADVANCE TO LEVEL 2: COLLÈGE ST-MICHEL!'
            : 'PRESS FIRE (SPACE / ENTER) FOR REMATCH   •   F2 TO SWITCH LEVEL';

        ctx.save();
        ctx.fillStyle = 'rgba(12, 16, 26, 0.88)';
        this._roundRect(this.width * 0.5 - 375, this.height - 104, 750, 84, 16);
        ctx.fill();
        ctx.strokeStyle = '#FFE55C';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = '900 26px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#FFE55C';
        ctx.fillText(title, this.width * 0.5, this.height - 65);

        ctx.font = '700 17px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#8FF0A4';
        ctx.fillText(nextPrompt, this.width * 0.5, this.height - 34);
        ctx.restore();
      }
    }

    _drawPlayerCard(x, y, player, kit, tag) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 16, 26, 0.84)';
      this._roundRect(x, y, 246, 66, 14);
      ctx.fill();
      ctx.strokeStyle = kit.scoreText;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      this._drawHeadSprite(player, x + 36, y + 33, 58);

      ctx.textAlign = 'left';
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = kit.scoreText;
      ctx.fillText(`${tag} • [${player.code}] #${player.number} ${player.role}`, x + 70, y + 23);

      ctx.font = '800 16.5px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(player.name, x + 70, y + 46);
      ctx.restore();
    }

    _drawCenterPlaque(title, bigScore, subtitle) {
      const ctx = this.ctx;
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 16, 26, 0.9)';
      this._roundRect(cx - 240, cy - 95, 480, 190, 20);
      ctx.fill();
      ctx.strokeStyle = '#FFE55C';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '900 32px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#FFE55C';
      ctx.fillText(title, cx, cy - 42);

      ctx.font = '900 52px "Chakra Petch", monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(bigScore, cx, cy + 16);

      ctx.font = '700 17px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#B8C8E6';
      ctx.fillText(subtitle, cx, cy + 62);
      ctx.restore();
    }

    _updateAndDrawConfetti(time) {
      const ctx = this.ctx;
      if (this.confetti.length === 0) {
        const colors = ['#FFE55C', '#FF5B52', '#5E8BFF', '#8FF0A4', '#FFFFFF', '#FF984F'];
        for (let i = 0; i < 70; i++) {
          this.confetti.push({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            vy: 1.4 + Math.random() * 2.2,
            phase: Math.random() * Math.PI * 2,
            color: colors[i % colors.length],
          });
        }
      }
      for (const c of this.confetti) {
        c.y += c.vy;
        c.x += Math.sin(time * 3 + c.phase) * 0.9;
        if (c.y > this.height) c.y = PITCH.standHeight;
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x, c.y, 7, 5);
      }
    }

    _roundRect(x, y, w, h, r) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  NS.PITCH = PITCH;
  NS.AssetStore = AssetStore;
  NS.GameRenderer = GameRenderer;
})((window.FRISOCCER = window.FRISOCCER || {}));
