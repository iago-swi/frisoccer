// Frisoccer · Cup Final '83 — Two-Level Arcade Gameplay, 7-a-side AI, & Ceremonies

(function (NS) {
  'use strict';

  const GRAVITY = 640;
  const C64_CLOCK_RATE = 1.45;
  const { C64_KITS, LEVELS, buildLevelSquads, shuffleLevelSquads, PITCH } = NS;

  class FrisoccerGame {
    constructor(renderer, sound, onUiSync) {
      this.renderer = renderer;
      this.sound = sound;
      this.onUiSync = onUiSync || (() => {});

      this.currentLevel = 1; // 1 = École du Botzet, 2 = Collège St-Michel
      this.homeCodesByLevel = {
        1: [...LEVELS[1].defaultHomeCodes],
        2: [...LEVELS[2].defaultHomeCodes],
      };
      this.awayCodesByLevel = {
        1: [...LEVELS[1].defaultAwayCodes],
        2: [...LEVELS[2].defaultAwayCodes],
      };

      const squads = buildLevelSquads(
        this.currentLevel,
        this.homeCodesByLevel[1],
        this.awayCodesByLevel[1]
      );
      this.homeSquad = squads.home;
      this.awaySquad = squads.away;

      this.homeKitIndex = 2; // Blue
      this.awayKitIndex = 0; // Red

      this.vsCpu = true;
      this.cpuLevel = LEVELS[1].defaultCpuLevel;

      this.phase = 'SPLASH';
      this.isDemo = false;
      this.menuIdleTimer = 0;

      this.scoreHome = 0;
      this.scoreAway = 0;
      this.half = 1;
      this.halfClock = 200;
      this.homeAttacksRight = true;

      this.cameraX = 0;
      this.players = [];
      this.activeHomeId = null;
      this.activeAwayHumanId = null;

      this.ball = {
        wx: 0,
        wz: 0.5,
        wh: 0,
        vx: 0,
        vz: 0,
        vh: 0,
        spinAngle: 0,
        owner: null,
        lastTouchTeam: 0,
        lastTouchPlayer: null,
        stealCooldown: 0,
      };

      this.goalNetPulseLeft = 0;
      this.goalNetPulseRight = 0;
      this.lastGoalTeam = 0;
      this.lastScorer = null;
      this.phaseTimer = 0;
      this.bannerText = '';
      this.bannerTimer = 0;

      this.setPiece = null;
      this.setPieceAim = { visible: false, wx: 0, wz: 0.5, dirX: 1, dirZ: 0 };
      this.trophyLady = null;

      this.keys = new Set();
      this.p1Charge = 0;
      this.p1Charging = false;
      this.p2Charge = 0;
      this.p2Charging = false;

      this._bindInputs();
    }

    get levelConfig() {
      return LEVELS[this.currentLevel] || LEVELS[1];
    }

    get homeKit() {
      return C64_KITS[this.homeKitIndex];
    }

    get awayKit() {
      return C64_KITS[this.awayKitIndex];
    }

    setLevel(levelId, startImmediately = false) {
      this.currentLevel = levelId === 2 ? 2 : 1;
      if (this.vsCpu) {
        this.cpuLevel = this.levelConfig.defaultCpuLevel;
      }
      this.reloadSquads();
      this.sound.menuBlip(this.currentLevel === 1 ? 520 : 700);
      this.menuIdleTimer = 0;
      if (startImmediately) {
        this.startMatch(false);
      } else if (this.phase !== 'SPLASH') {
        this.goToKitSelect();
      } else {
        this.onUiSync();
      }
    }

    toggleLevel() {
      this.setLevel(this.currentLevel === 1 ? 2 : 1, false);
    }

    shuffleLineup() {
      const shuffled = shuffleLevelSquads(this.currentLevel);
      this.homeCodesByLevel[this.currentLevel] = shuffled.home.map((p) => p.code);
      this.awayCodesByLevel[this.currentLevel] = shuffled.away.map((p) => p.code);
      this.homeSquad = shuffled.home;
      this.awaySquad = shuffled.away;
      this.sound.menuBlip(610);
      this.menuIdleTimer = 0;
      if (this.phase === 'PLAYING' || this.phase === 'WALKOUT') {
        this.startMatch(this.isDemo);
      } else {
        this.onUiSync();
      }
    }

    reloadSquads() {
      const squads = buildLevelSquads(
        this.currentLevel,
        this.homeCodesByLevel[this.currentLevel],
        this.awayCodesByLevel[this.currentLevel]
      );
      this.homeSquad = squads.home;
      this.awaySquad = squads.away;
      for (const p of this.players) {
        const srcList = p.team === 0 ? this.homeSquad : this.awaySquad;
        const match = srcList.find((s) => s.code === p.code);
        if (match) {
          p.name = match.name;
          p.shortName = match.shortName;
          p.customPhotoDataUrl = match.customPhotoDataUrl;
        }
      }
      this.onUiSync();
    }

    cycleHomeKit() {
      this.homeKitIndex = (this.homeKitIndex + 1) % C64_KITS.length;
      if (this.homeKitIndex === this.awayKitIndex) {
        this.homeKitIndex = (this.homeKitIndex + 1) % C64_KITS.length;
      }
      this.sound.menuBlip(520);
      this.menuIdleTimer = 0;
      this.onUiSync();
    }

    cycleAwayKit() {
      this.awayKitIndex = (this.awayKitIndex + 1) % C64_KITS.length;
      if (this.awayKitIndex === this.homeKitIndex) {
        this.awayKitIndex = (this.awayKitIndex + 1) % C64_KITS.length;
      }
      this.sound.menuBlip(620);
      this.menuIdleTimer = 0;
      this.onUiSync();
    }

    cycleModeAndDifficulty() {
      if (!this.vsCpu) {
        this.vsCpu = true;
        this.cpuLevel = 1;
      } else if (this.cpuLevel < 9) {
        this.cpuLevel++;
      } else {
        this.vsCpu = false;
      }
      this.sound.menuBlip(this.vsCpu ? 380 + this.cpuLevel * 45 : 740);
      this.menuIdleTimer = 0;
      this.onUiSync();
    }

    toggleGrayscale() {
      this.renderer.grayscale = !this.renderer.grayscale;
      this.sound.menuBlip(440);
      this.menuIdleTimer = 0;
      this.onUiSync();
    }

    goToKitSelect() {
      this.phase = 'KIT_SELECT';
      this.isDemo = false;
      this.menuIdleTimer = 0;
      this.sound.setCrowdActive(false);
      this.onUiSync();
    }

    startMatch(isDemo = false) {
      this.sound.ensure();
      this.isDemo = isDemo;
      this.scoreHome = 0;
      this.scoreAway = 0;
      this.half = 1;
      this.halfClock = 200;
      this.homeAttacksRight = true;
      this.renderer.confetti = [];
      this.trophyLady = null;

      this._spawnPlayersForWalkout();
      this._resetBallCenter();
      this.cameraX = 0;
      this.phase = 'WALKOUT';
      this.phaseTimer = 2.0;
      this.bannerText = isDemo ? 'DEMO MATCH' : this.levelConfig.title;
      this.bannerTimer = 2.2;
      this.sound.setCrowdActive(true);
      this.onUiSync();
    }

    _spawnPlayersForWalkout() {
      this.players = [];
      const buildTeam = (squad, teamIdx) => {
        const attacksRight = teamIdx === 0 ? this.homeAttacksRight : !this.homeAttacksRight;
        const sideSign = attacksRight ? 1 : -1;
        squad.forEach((tpl, idx) => {
          const targetX = tpl.homeX * PITCH.halfLength * sideSign;
          const targetZ = tpl.homeZ;
          this.players.push({
            ...tpl,
            team: teamIdx,
            wx: (teamIdx === 0 ? -26 : 26) + (idx % 2) * 14 * (teamIdx === 0 ? -1 : 1),
            wz: -0.02 - idx * 0.03,
            wh: 0,
            vx: 0,
            vz: 0,
            vh: 0,
            facingX: attacksRight ? 1 : -1,
            facingZ: 0,
            targetX,
            targetZ,
            animPhase: Math.random() * Math.PI * 2,
            kickTimer: 0,
            headerTimer: 0,
            diveTimer: 0,
            diveDir: 0,
            aiCooldown: 0,
            liftingTrophy: false,
          });
        });
      };

      buildTeam(this.homeSquad, 0);
      buildTeam(this.awaySquad, 1);
      this._updateActiveControlledPlayers(true);
    }

    _positionPlayersForKickoff(kickoffTeam = 0) {
      for (const p of this.players) {
        const attacksRight = p.team === 0 ? this.homeAttacksRight : !this.homeAttacksRight;
        const sideSign = attacksRight ? 1 : -1;
        p.wx = p.homeX * PITCH.halfLength * sideSign;
        p.wz = p.homeZ;
        p.wh = 0;
        p.vx = 0;
        p.vz = 0;
        p.vh = 0;
        p.diveTimer = 0;
        p.liftingTrophy = false;
        p.facingX = attacksRight ? 1 : -1;
        p.facingZ = 0;
      }
      const taker =
        this.players.find((p) => p.team === kickoffTeam && p.isCaptain) ||
        this.players.find((p) => p.team === kickoffTeam && p.role === 'FWD');
      if (taker) {
        const attacksRight = kickoffTeam === 0 ? this.homeAttacksRight : !this.homeAttacksRight;
        taker.wx = attacksRight ? -24 : 24;
        taker.wz = 0.5;
      }
      this._resetBallCenter();
      this._updateActiveControlledPlayers(true);
    }

    _resetBallCenter() {
      this.ball.wx = 0;
      this.ball.wz = 0.5;
      this.ball.wh = 0;
      this.ball.vx = 0;
      this.ball.vz = 0;
      this.ball.vh = 0;
      this.ball.owner = null;
      this.ball.stealCooldown = 0;
    }

    _bindInputs() {
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
          return;
        }

        if (e.code === 'F1') {
          e.preventDefault();
          this.cycleHomeKit();
          return;
        }
        if (e.code === 'F2') {
          e.preventDefault();
          this.toggleLevel();
          return;
        }
        if (e.code === 'F3') {
          e.preventDefault();
          this.cycleAwayKit();
          return;
        }
        if (e.code === 'F4') {
          e.preventDefault();
          this.shuffleLineup();
          return;
        }
        if (e.code === 'F5') {
          e.preventDefault();
          if (this.phase === 'SPLASH' || this.phase === 'KIT_SELECT') {
            this.cycleModeAndDifficulty();
          }
          return;
        }
        if (e.code === 'F7') {
          e.preventDefault();
          this.toggleGrayscale();
          return;
        }

        if (e.code === 'KeyM') {
          this.sound.toggleMute();
          this.onUiSync();
          return;
        }
        if (e.code === 'KeyN') {
          this.renderer.showAllNames = !this.renderer.showAllNames;
          return;
        }

        if (e.code === 'Escape') {
          if (this.phase !== 'SPLASH' && this.phase !== 'KIT_SELECT') {
            this.goToKitSelect();
          }
          return;
        }

        if (this.phase === 'SPLASH') {
          if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            this.sound.ensure();
            this.sound.menuBlip(660);
            this.goToKitSelect();
          }
          return;
        }

        if (this.phase === 'KIT_SELECT') {
          if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            this.startMatch(false);
          }
          return;
        }

        if (this.isDemo && (e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          this.goToKitSelect();
          return;
        }

        if (this.phase === 'WALKOUT' && (e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          this._positionPlayersForKickoff(0);
          this.phase = 'PLAYING';
          this.bannerTimer = 0;
          this.sound.whistle(false);
          return;
        }

        if (this.phase === 'TROPHY_CEREMONY' && (e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          if (this.scoreHome > this.scoreAway && this.currentLevel === 1) {
            this.setLevel(2, true);
          } else {
            this.startMatch(false);
          }
          return;
        }

        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }

        if (!e.repeat) {
          this._onActionKeyDown(e.code);
        }
        this.keys.add(e.code);
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
        this._onActionKeyUp(e.code);
      });
    }

    _isP1FireCode(code) {
      if (this.vsCpu) {
        return code === 'Space' || code === 'Enter' || code === 'KeyZ' || code === 'KeyJ';
      }
      return code === 'Space' || code === 'KeyF' || code === 'KeyZ';
    }

    _isP1LobCode(code) {
      if (this.vsCpu) {
        return code === 'KeyX' || code === 'KeyK' || code === 'ShiftLeft' || code === 'ShiftRight';
      }
      return code === 'KeyG' || code === 'KeyX' || code === 'ShiftLeft';
    }

    _isP2FireCode(code) {
      return !this.vsCpu && (code === 'Enter' || code === 'ShiftRight' || code === 'Numpad0');
    }

    _isP2LobCode(code) {
      return !this.vsCpu && (code === 'Slash' || code === 'Period' || code === 'NumpadDecimal');
    }

    _onActionKeyDown(code) {
      if (this._isP1FireCode(code)) {
        this.p1Charging = true;
        this.p1Charge = 0;
      } else if (this._isP1LobCode(code)) {
        this._triggerHumanAction(0, true);
      } else if (this._isP2FireCode(code)) {
        this.p2Charging = true;
        this.p2Charge = 0;
      } else if (this._isP2LobCode(code)) {
        this._triggerHumanAction(1, true);
      }
    }

    _onActionKeyUp(code) {
      if (this._isP1FireCode(code) && this.p1Charging) {
        const isHigh = this.p1Charge >= 0.17;
        this.p1Charging = false;
        this.p1Charge = 0;
        this._triggerHumanAction(0, isHigh);
      } else if (this._isP2FireCode(code) && this.p2Charging) {
        const isHigh = this.p2Charge >= 0.17;
        this.p2Charging = false;
        this.p2Charge = 0;
        this._triggerHumanAction(1, isHigh);
      }
    }

    _getHumanMoveVector(teamIdx) {
      let dx = 0;
      let dz = 0;

      if (teamIdx === 0) {
        const useArrowsToo = this.vsCpu;
        if (this.keys.has('KeyA') || (useArrowsToo && this.keys.has('ArrowLeft'))) dx -= 1;
        if (this.keys.has('KeyD') || (useArrowsToo && this.keys.has('ArrowRight'))) dx += 1;
        if (this.keys.has('KeyW') || (useArrowsToo && this.keys.has('ArrowUp'))) dz -= 1;
        if (this.keys.has('KeyS') || (useArrowsToo && this.keys.has('ArrowDown'))) dz += 1;
      } else if (!this.vsCpu && teamIdx === 1) {
        if (this.keys.has('ArrowLeft')) dx -= 1;
        if (this.keys.has('ArrowRight')) dx += 1;
        if (this.keys.has('ArrowUp')) dz -= 1;
        if (this.keys.has('ArrowDown')) dz += 1;
      }

      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[teamIdx];
      if (pad) {
        const ax = pad.axes[0] || 0;
        const ay = pad.axes[1] || 0;
        if (Math.abs(ax) > 0.25) dx += ax;
        if (Math.abs(ay) > 0.25) dz += ay;
        if (pad.buttons[14] && pad.buttons[14].pressed) dx -= 1;
        if (pad.buttons[15] && pad.buttons[15].pressed) dx += 1;
        if (pad.buttons[12] && pad.buttons[12].pressed) dz -= 1;
        if (pad.buttons[13] && pad.buttons[13].pressed) dz += 1;
      }

      const len = Math.hypot(dx, dz);
      if (len > 0.01) {
        return { dx: dx / len, dz: dz / len, moving: true };
      }
      return { dx: 0, dz: 0, moving: false };
    }

    _triggerHumanAction(teamIdx, isHighKick) {
      if (this.isDemo) return;

      if (this.phase === 'SET_PIECE' && this.setPiece && this.setPiece.team === teamIdx) {
        this._executeSetPiece(isHighKick);
        return;
      }

      if (this.phase !== 'PLAYING') return;

      if (this.ball.owner && this.ball.owner.team === teamIdx && this.ball.owner.role === 'GK') {
        const gk = this.ball.owner;
        const move = this._getHumanMoveVector(teamIdx);
        const attackSign = this._teamAttackSign(teamIdx);
        this._kickBall(gk, attackSign, move.dz * 0.55, true, 1.12);
        return;
      }

      const activeId = teamIdx === 0 ? this.activeHomeId : this.activeAwayHumanId;
      const player = this.players.find((p) => p.id === activeId);
      if (!player) return;

      const move = this._getHumanMoveVector(teamIdx);
      const dirX = move.moving ? move.dx : player.facingX;
      const dirZ = move.moving ? move.dz : player.facingZ;

      const distX = this.ball.wx - player.wx;
      const distZ = (this.ball.wz - player.wz) * 520;
      const dist = Math.hypot(distX, distZ);

      if (this.ball.owner === player || (dist < 46 && this.ball.wh < 42)) {
        this._kickBallWithSmartAssist(player, dirX, dirZ, isHighKick);
      } else {
        const toBallLen = Math.max(1, Math.hypot(distX, distZ));
        player.vx = (distX / toBallLen) * 340;
        player.vz = (distZ / toBallLen / 520) * 340;
        player.kickTimer = 0.16;
      }
    }

    _kickBallWithSmartAssist(player, rawDirX, rawDirZ, isHigh) {
      const attackSign = this._teamAttackSign(player.team);
      let dirX = rawDirX;
      let dirZ = rawDirZ;
      if (Math.hypot(dirX, dirZ) < 0.05) {
        dirX = attackSign;
        dirZ = 0;
      } else {
        const l = Math.hypot(dirX, dirZ);
        dirX /= l;
        dirZ /= l;
      }

      const goalX = attackSign * PITCH.halfLength;
      const distToGoal = Math.abs(goalX - player.wx);
      const aimingAtGoal = dirX * attackSign > 0.35;

      if (distToGoal < 470 && aimingAtGoal) {
        const targetZ = Math.max(
          PITCH.goalZMin + 0.04,
          Math.min(PITCH.goalZMax - 0.04, 0.5 + dirZ * 0.16)
        );
        const gx = goalX - player.wx;
        const gz = (targetZ - player.wz) * 520;
        const gl = Math.hypot(gx, gz);
        dirX = gx / gl;
        dirZ = gz / gl;
        this._kickBall(player, dirX, dirZ, isHigh, isHigh ? 0.96 : 1.12);
        return;
      }

      let bestMate = null;
      let bestScore = -1;
      for (const mate of this.players) {
        if (mate.team !== player.team || mate.id === player.id || mate.role === 'GK') continue;
        const mx = mate.wx - player.wx;
        const mz = (mate.wz - player.wz) * 520;
        const md = Math.hypot(mx, mz);
        if (md < 65 || md > 560) continue;
        const dot = (mx / md) * dirX + (mz / md) * dirZ;
        if (dot > 0.8 && dot > bestScore) {
          bestScore = dot;
          bestMate = { mx, mz, md };
        }
      }

      if (bestMate) {
        const tx = bestMate.mx / bestMate.md;
        const tz = bestMate.mz / bestMate.md;
        dirX = dirX * 0.35 + tx * 0.65;
        dirZ = dirZ * 0.35 + tz * 0.65;
        const nl = Math.hypot(dirX, dirZ);
        dirX /= nl;
        dirZ /= nl;
      }

      this._kickBall(player, dirX, dirZ, isHigh, 1.0);
    }

    _kickBall(player, dirX, dirZ, isHigh, powerMult = 1.0) {
      const norm = Math.max(0.01, Math.hypot(dirX, dirZ));
      const nx = dirX / norm;
      const nz = dirZ / norm;

      const baseSpeed = (isHigh ? 490 : 620) * powerMult;
      const isGkPunt = player.role === 'GK';
      this.ball.owner = null;
      this.ball.stealCooldown = isGkPunt ? 0.34 : 0.18;
      this.ball.lastTouchTeam = player.team;
      this.ball.lastTouchPlayer = player;

      this.ball.wx = player.wx + nx * (isGkPunt ? 30 : 22);
      this.ball.wz = Math.max(0.01, Math.min(0.99, player.wz + nz * 0.03));
      this.ball.vx = nx * baseSpeed;
      this.ball.vz = (nz * baseSpeed) / 520;
      this.ball.vh = isHigh ? 295 * powerMult : 48;
      if (isGkPunt) this.ball.wh = 34;
      else if (isHigh && this.ball.wh < 8) this.ball.wh = 8;

      player.facingX = nx;
      player.facingZ = nz;
      player.kickTimer = 0.22;

      this.sound.kick(isHigh);
    }

    _teamAttackSign(teamIdx) {
      const attacksRight = teamIdx === 0 ? this.homeAttacksRight : !this.homeAttacksRight;
      return attacksRight ? 1 : -1;
    }

    update(dt) {
      const clampedDt = Math.min(0.05, dt);

      if (this.bannerTimer > 0) this.bannerTimer -= clampedDt;
      if (this.goalNetPulseLeft > 0)
        this.goalNetPulseLeft = Math.max(0, this.goalNetPulseLeft - clampedDt * 2.4);
      if (this.goalNetPulseRight > 0)
        this.goalNetPulseRight = Math.max(0, this.goalNetPulseRight - clampedDt * 2.4);

      if (this.p1Charging) {
        this.p1Charge += clampedDt;
        if (this.p1Charge >= 0.34) {
          this.p1Charging = false;
          this.p1Charge = 0;
          this._triggerHumanAction(0, true);
        }
      }
      if (this.p2Charging) {
        this.p2Charge += clampedDt;
        if (this.p2Charge >= 0.34) {
          this.p2Charging = false;
          this.p2Charge = 0;
          this._triggerHumanAction(1, true);
        }
      }

      if (this.phase === 'SPLASH') return;

      if (this.phase === 'KIT_SELECT') {
        this.menuIdleTimer += clampedDt;
        if (this.menuIdleTimer > 28) {
          this.menuIdleTimer = 0;
          this.startMatch(true);
        }
        return;
      }

      if (this.phase === 'WALKOUT') {
        this._updateWalkout(clampedDt);
        return;
      }

      if (this.phase === 'GOAL_CELEBRATION') {
        this._updateGoalCelebration(clampedDt);
        return;
      }

      if (this.phase === 'HALFTIME') {
        this.phaseTimer -= clampedDt;
        if (this.phaseTimer <= 0) {
          this.half = 2;
          this.halfClock = 200;
          this.homeAttacksRight = !this.homeAttacksRight;
          this._positionPlayersForKickoff(1);
          this.phase = 'PLAYING';
          this.bannerText = 'SECOND HALF — 200 SECONDS';
          this.bannerTimer = 1.8;
          this.sound.whistle(false);
        }
        return;
      }

      if (this.phase === 'TROPHY_CEREMONY') {
        this._updateTrophyCeremony(clampedDt);
        return;
      }

      if (this.phase === 'SET_PIECE') {
        this._updateSetPiece(clampedDt);
        this._updateCamera(clampedDt);
        return;
      }

      this.halfClock -= clampedDt * C64_CLOCK_RATE;
      if (this.halfClock <= 0) {
        this.halfClock = 0;
        this.sound.whistle(true);
        if (this.half === 1) {
          this.phase = 'HALFTIME';
          this.phaseTimer = 2.6;
        } else {
          this._beginTrophyCeremony();
        }
        return;
      }

      this._updateActiveControlledPlayers(false);
      this._updatePlayers(clampedDt);
      this._updateBall(clampedDt);
      this._updateCamera(clampedDt);
    }

    _updateWalkout(dt) {
      let allArrived = true;
      for (const p of this.players) {
        const dx = p.targetX - p.wx;
        const dz = (p.targetZ - p.wz) * 520;
        const d = Math.hypot(dx, dz);
        if (d > 10) {
          allArrived = false;
          const spd = 420;
          p.vx = (dx / d) * spd;
          p.vz = (dz / d / 520) * spd;
          p.wx += p.vx * dt;
          p.wz += p.vz * dt;
          p.facingX = dx >= 0 ? 1 : -1;
          p.animPhase += dt * 13;
        } else {
          p.wx = p.targetX;
          p.wz = p.targetZ;
          p.vx = 0;
          p.vz = 0;
          p.facingX = this._teamAttackSign(p.team);
        }
      }
      this.phaseTimer -= dt;
      if (allArrived || this.phaseTimer <= -1.2) {
        this._positionPlayersForKickoff(0);
        this.phase = 'PLAYING';
        this.sound.whistle(false);
      }
    }

    _updateActiveControlledPlayers(force) {
      if (this.isDemo) {
        this.activeHomeId = null;
        this.activeAwayHumanId = null;
        return;
      }

      this.activeHomeId = this._pickBestActiveOutfield(0, force ? null : this.activeHomeId);
      if (!this.vsCpu) {
        this.activeAwayHumanId = this._pickBestActiveOutfield(
          1,
          force ? null : this.activeAwayHumanId
        );
      } else {
        this.activeAwayHumanId = null;
      }
    }

    _pickBestActiveOutfield(teamIdx, currentId) {
      if (this.ball.owner && this.ball.owner.team === teamIdx && this.ball.owner.role !== 'GK') {
        return this.ball.owner.id;
      }

      let bestId = currentId;
      let bestDist = Infinity;
      let currentDist = Infinity;

      for (const p of this.players) {
        if (p.team !== teamIdx || p.role === 'GK') continue;
        const d = Math.hypot(p.wx - this.ball.wx, (p.wz - this.ball.wz) * 520);
        if (p.id === currentId) currentDist = d;
        if (d < bestDist) {
          bestDist = d;
          bestId = p.id;
        }
      }

      if (currentId && currentDist < bestDist + 42) {
        return currentId;
      }
      return bestId;
    }

    _updatePlayers(dt) {
      for (const p of this.players) {
        if (p.kickTimer > 0) p.kickTimer = Math.max(0, p.kickTimer - dt);
        if (p.headerTimer > 0) p.headerTimer = Math.max(0, p.headerTimer - dt);
        if (p.diveTimer > 0) p.diveTimer = Math.max(0, p.diveTimer - dt);
        if (p.aiCooldown > 0) p.aiCooldown = Math.max(0, p.aiCooldown - dt);

        if (p.wh > 0 || p.vh !== 0) {
          p.wh += p.vh * dt;
          p.vh -= GRAVITY * 1.25 * dt;
          if (p.wh <= 0) {
            p.wh = 0;
            p.vh = 0;
          }
        }

        if (p.role === 'GK') {
          this._updateGoalkeeper(p, dt);
          continue;
        }

        const isHumanP1 = !this.isDemo && p.team === 0 && p.id === this.activeHomeId;
        const isHumanP2 =
          !this.isDemo && !this.vsCpu && p.team === 1 && p.id === this.activeAwayHumanId;

        if (isHumanP1 || isHumanP2) {
          this._updateHumanOutfield(p, isHumanP1 ? 0 : 1, dt);
        } else {
          this._updateAiOutfield(p, dt);
        }

        p.wx = Math.max(-PITCH.halfLength - 28, Math.min(PITCH.halfLength + 28, p.wx));
        p.wz = Math.max(-0.02, Math.min(1.02, p.wz));

        const spd = Math.hypot(p.vx, p.vz * 520);
        if (spd > 12) {
          p.animPhase += dt * (4.5 + spd * 0.032);
        }
      }

      for (let i = 0; i < this.players.length; i++) {
        for (let j = i + 1; j < this.players.length; j++) {
          const a = this.players[i];
          const b = this.players[j];
          const dx = b.wx - a.wx;
          const dz = (b.wz - a.wz) * 520;
          const d = Math.hypot(dx, dz);
          if (d > 0.1 && d < 26) {
            const push = (26 - d) * 0.5;
            const nx = dx / d;
            const nz = dz / d;
            a.wx -= nx * push;
            a.wz -= (nz * push) / 520;
            b.wx += nx * push;
            b.wz += (nz * push) / 520;
          }
        }
      }
    }

    _updateHumanOutfield(p, teamIdx, dt) {
      const move = this._getHumanMoveVector(teamIdx);
      const hasBall = this.ball.owner === p;
      const maxSpd = (hasBall ? 275 : 292) * p.speed;

      if (move.moving) {
        p.vx = move.dx * maxSpd;
        p.vz = (move.dz * maxSpd) / 520;
        p.facingX = move.dx;
        p.facingZ = move.dz;
      } else {
        p.vx *= 0.72;
        p.vz *= 0.72;
      }

      p.wx += p.vx * dt;
      p.wz += p.vz * dt;
    }

    _updateAiOutfield(p, dt) {
      const attackSign = this._teamAttackSign(p.team);
      const levelFactor =
        p.team === 0 && !this.isDemo ? 0.55 : (this.cpuLevel - 1) / 8;
      const aiSpeed = (205 + levelFactor * 95) * p.speed;

      if (this.ball.owner === p) {
        const goalX = attackSign * PITCH.halfLength;
        const distGoal = Math.abs(goalX - p.wx);

        const targetZ = 0.5 + Math.sin(p.animPhase * 0.25) * 0.14;
        const gx = goalX - p.wx;
        const gz = (targetZ - p.wz) * 520;
        const gl = Math.max(1, Math.hypot(gx, gz));
        p.vx = (gx / gl) * aiSpeed * 0.94;
        p.vz = (gz / gl / 520) * aiSpeed * 0.94;
        p.facingX = gx / gl;
        p.facingZ = gz / gl;
        p.wx += p.vx * dt;
        p.wz += p.vz * dt;

        if (p.aiCooldown <= 0) {
          const shootRange = 250 + levelFactor * 140;
          if (distGoal < shootRange) {
            const aimZ = 0.38 + Math.random() * 0.24;
            const sx = goalX - p.wx;
            const sz = (aimZ - p.wz) * 520;
            const highChance = levelFactor * 0.32;
            this._kickBall(p, sx, sz, Math.random() < highChance, 0.95 + levelFactor * 0.18);
            p.aiCooldown = 0.45;
            return;
          }

          const nearestOpp = this._nearestOpponentDist(p);
          if (nearestOpp < 62 + levelFactor * 36 && Math.random() < 0.35 + levelFactor * 0.45) {
            const mate = this._findBestForwardTeammate(p, attackSign);
            if (mate) {
              this._kickBall(
                p,
                mate.wx - p.wx,
                (mate.wz - p.wz) * 520,
                Math.random() < 0.25,
                0.92
              );
              p.aiCooldown = 0.5;
              return;
            }
          }
          p.aiCooldown = 0.28 - levelFactor * 0.16;
        }
        return;
      }

      const keeperHoldingOpp =
        this.ball.owner && this.ball.owner.role === 'GK' && this.ball.owner.team !== p.team;
      const chaser = keeperHoldingOpp ? null : this._getDesignatedAiChaser(p.team);
      let tx;
      let tz;

      if (chaser && chaser.id === p.id) {
        tx = this.ball.wx;
        tz = this.ball.wz;
      } else {
        const ballRefX = keeperHoldingOpp ? 0 : this.ball.wx;
        const ballShift = ballRefX * 0.42;
        const baseHomeX = p.homeX * PITCH.halfLength * attackSign;
        const attackPush =
          !keeperHoldingOpp && this.ball.lastTouchTeam === p.team
            ? attackSign * 145
            : -attackSign * 40;
        const maxAdvance = keeperHoldingOpp ? PITCH.halfLength - 340 : PITCH.halfLength - 130;
        tx = Math.max(-maxAdvance, Math.min(maxAdvance, baseHomeX * 0.58 + ballShift + attackPush));
        tz = p.homeZ + (this.ball.wz - 0.5) * 0.18;
        tz = Math.max(0.1, Math.min(0.9, tz));
      }

      const dx = tx - p.wx;
      const dz = (tz - p.wz) * 520;
      const dist = Math.hypot(dx, dz);

      if (dist > 14) {
        const spd = chaser && chaser.id === p.id ? aiSpeed : aiSpeed * 0.82;
        p.vx = (dx / dist) * spd;
        p.vz = (dz / dist / 520) * spd;
        p.facingX = dx >= 0 ? 1 : -1;
        p.facingZ = dz / dist;
        p.wx += p.vx * dt;
        p.wz += p.vz * dt;
      } else {
        p.vx *= 0.75;
        p.vz *= 0.75;
        p.facingX = this.ball.wx >= p.wx ? 1 : -1;
      }
    }

    _getDesignatedAiChaser(teamIdx) {
      if (!this.isDemo && teamIdx === 0) return null;
      if (!this.isDemo && !this.vsCpu && teamIdx === 1) return null;

      let best = null;
      let bestD = Infinity;
      for (const p of this.players) {
        if (p.team !== teamIdx || p.role === 'GK') continue;
        const d = Math.hypot(p.wx - this.ball.wx, (p.wz - this.ball.wz) * 520);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    }

    _nearestOpponentDist(player) {
      let best = Infinity;
      for (const other of this.players) {
        if (other.team === player.team) continue;
        const d = Math.hypot(other.wx - player.wx, (other.wz - player.wz) * 520);
        if (d < best) best = d;
      }
      return best;
    }

    _findBestForwardTeammate(player, attackSign) {
      let best = null;
      let bestScore = -Infinity;
      for (const mate of this.players) {
        if (mate.team !== player.team || mate.id === player.id || mate.role === 'GK') continue;
        const forwardGain = (mate.wx - player.wx) * attackSign;
        const dist = Math.hypot(mate.wx - player.wx, (mate.wz - player.wz) * 520);
        if (dist < 80 || dist > 540) continue;
        const score = forwardGain - Math.abs(dist - 240) * 0.4;
        if (score > bestScore) {
          bestScore = score;
          best = mate;
        }
      }
      return best;
    }

    _updateGoalkeeper(gk, dt) {
      const attackSign = this._teamAttackSign(gk.team);
      const defendGoalX = -attackSign * (PITCH.halfLength - 34);
      gk.facingX = attackSign;

      if (this.ball.owner === gk) {
        gk.vx = 0;
        gk.vz = 0;
        gk.aiCooldown -= dt;
        const isHumanTeam =
          !this.isDemo && (gk.team === 0 || (!this.vsCpu && gk.team === 1));
        if (gk.aiCooldown <= 0) {
          const aimZ = (Math.random() - 0.5) * 0.45;
          this._kickBall(gk, attackSign, aimZ, true, 1.08);
        } else if (isHumanTeam) {
          const move = this._getHumanMoveVector(gk.team);
          gk.wz = Math.max(
            PITCH.goalZMin + 0.02,
            Math.min(PITCH.goalZMax - 0.02, gk.wz + move.dz * 0.25 * dt)
          );
        }
        return;
      }

      const levelFactor = gk.team === 0 && !this.isDemo ? 0.62 : (this.cpuLevel - 1) / 8;
      const gkSpeed = 145 + levelFactor * 115;

      const targetZ = Math.max(
        PITCH.goalZMin - 0.02,
        Math.min(PITCH.goalZMax + 0.02, 0.5 + (this.ball.wz - 0.5) * 0.78)
      );
      const dx = defendGoalX - gk.wx;
      const dz = (targetZ - gk.wz) * 520;
      const dist = Math.hypot(dx, dz);

      if (dist > 5) {
        const spd = gk.diveTimer > 0 ? gkSpeed * 1.45 : gkSpeed;
        gk.vx = (dx / dist) * spd;
        gk.vz = (dz / dist / 520) * spd;
        gk.wx += gk.vx * dt;
        gk.wz += gk.vz * dt;
        gk.animPhase += dt * 9;
      } else {
        gk.vx = 0;
        gk.vz = 0;
      }

      const ballMovingAtGoal = this.ball.vx * -attackSign > 180;
      const distBallX = Math.abs(this.ball.wx - gk.wx);
      if (
        ballMovingAtGoal &&
        distBallX < 210 &&
        gk.diveTimer <= 0 &&
        Math.abs(this.ball.wz - gk.wz) < 0.22
      ) {
        const tCross = distBallX / Math.max(120, Math.abs(this.ball.vx));
        const predZ = this.ball.wz + this.ball.vz * tCross;
        if (predZ > PITCH.goalZMin - 0.06 && predZ < PITCH.goalZMax + 0.06) {
          const dzDive = predZ - gk.wz;
          if (Math.abs(dzDive) > 0.035) {
            gk.diveTimer = 0.44;
            gk.diveDir = dzDive > 0 ? 1 : -1;
            gk.vz = gk.diveDir * (0.32 + levelFactor * 0.24);
          }
        }
      }
    }

    _updateBall(dt) {
      const b = this.ball;
      if (b.stealCooldown > 0) b.stealCooldown = Math.max(0, b.stealCooldown - dt);

      if (b.owner) {
        const p = b.owner;
        if (p.role === 'GK') {
          b.wx = p.wx + p.facingX * 14;
          b.wz = p.wz;
          b.wh = 28;
          b.vx = 0;
          b.vz = 0;
          b.vh = 0;
        } else {
          const spd = Math.hypot(p.vx, p.vz * 520);
          const lead = 17 + Math.min(8, spd * 0.025);
          b.wx = p.wx + p.facingX * lead;
          b.wz = Math.max(0.005, Math.min(0.995, p.wz + p.facingZ * 0.024));
          b.wh = spd > 20 ? Math.abs(Math.sin(p.animPhase * 1.2)) * 4 : 0;
          b.vx = p.vx;
          b.vz = p.vz;
          b.vh = 0;
          b.spinAngle += (p.vx * dt) / 14;
        }
      } else {
        b.wx += b.vx * dt;
        b.wz += b.vz * dt;
        b.wh += b.vh * dt;
        b.spinAngle += (b.vx * dt) / 16;

        if (b.wh > 0 || b.vh > 0) {
          b.vh -= GRAVITY * dt;
          b.vx *= 1 - 0.16 * dt;
          b.vz *= 1 - 0.16 * dt;
          if (b.wh <= 0) {
            b.wh = 0;
            if (Math.abs(b.vh) > 85) {
              b.vh = -b.vh * 0.52;
              b.vx *= 0.86;
              b.vz *= 0.86;
              this.sound.bounce();
            } else {
              b.vh = 0;
            }
          }
        } else {
          const drag = Math.pow(0.18, dt);
          b.vx *= drag;
          b.vz *= drag;
          if (Math.hypot(b.vx, b.vz * 520) < 8) {
            b.vx = 0;
            b.vz = 0;
          }
        }
      }

      this._checkPlayerBallContacts();
      this._checkPitchBoundaries();
    }

    _checkPlayerBallContacts() {
      const b = this.ball;

      for (const p of this.players) {
        if (b.owner === p) continue;
        if (b.owner && b.owner.role === 'GK') continue;

        const dx = b.wx - p.wx;
        const dz = (b.wz - p.wz) * 520;
        const dist = Math.hypot(dx, dz);

        if (p.role === 'GK') {
          const reach = p.diveTimer > 0 ? 44 : 28;
          if (dist < reach && b.wh < PITCH.goalHeight - 6) {
            const shotSpeed = Math.hypot(b.vx, b.vz * 520);
            if (b.owner !== null || shotSpeed > 360) {
              if (shotSpeed > 560 && p.diveTimer > 0) {
                const attackSign = this._teamAttackSign(p.team);
                b.owner = null;
                b.vx = attackSign * 260;
                b.vz = (p.diveDir || 1) * 0.42;
                b.vh = 140;
                b.stealCooldown = 0.22;
                b.lastTouchTeam = p.team;
                b.lastTouchPlayer = p;
                this.sound.kick(false);
                this.sound.crowdRoar(1.1);
                return;
              }
            }
            b.owner = p;
            b.lastTouchTeam = p.team;
            b.lastTouchPlayer = p;
            b.stealCooldown = 0.35;
            p.aiCooldown = !this.isDemo && p.team === 0 ? 2.1 : 0.85;
            this.sound.header();
            return;
          }
          continue;
        }

        if (!b.owner && b.wh >= 28 && b.wh <= 88 && dist < 28 && b.stealCooldown <= 0) {
          p.headerTimer = 0.26;
          if (p.wh === 0) p.vh = 165;
          b.lastTouchTeam = p.team;
          b.lastTouchPlayer = p;
          b.stealCooldown = 0.22;

          const attackSign = this._teamAttackSign(p.team);
          const isHuman =
            !this.isDemo &&
            ((p.team === 0 && p.id === this.activeHomeId) ||
              (!this.vsCpu && p.team === 1 && p.id === this.activeAwayHumanId));
          const move = isHuman
            ? this._getHumanMoveVector(p.team)
            : { dx: attackSign, dz: 0, moving: true };

          const goalX = attackSign * PITCH.halfLength;
          const nearOpponentBox = Math.abs(goalX - p.wx) < 380;

          if (nearOpponentBox && (move.dx * attackSign >= 0 || !move.moving)) {
            const gz = (0.5 + (move.dz || 0) * 0.14 - p.wz) * 520;
            const gx = goalX - p.wx;
            const gl = Math.max(1, Math.hypot(gx, gz));
            b.vx = (gx / gl) * 520;
            b.vz = (gz / gl / 520) * 520;
            b.vh = 70;
          } else if (move.moving) {
            b.vx = move.dx * 305;
            b.vz = (move.dz * 305) / 520;
            b.vh = 205;
            b.wh = Math.max(b.wh, 46);
          } else {
            b.vx = attackSign * 360;
            b.vz = 0;
            b.vh = 150;
          }

          this.sound.header();
          return;
        }

        if (b.wh < 28 && dist < 24 && b.stealCooldown <= 0) {
          if (b.owner && b.owner.team === p.team) continue;
          b.owner = p;
          b.lastTouchTeam = p.team;
          b.lastTouchPlayer = p;
          b.stealCooldown = 0.28;
          p.aiCooldown = 0.24;
          this._updateActiveControlledPlayers(false);
          return;
        }
      }
    }

    _checkPitchBoundaries() {
      const b = this.ball;
      if (b.owner && b.owner.role === 'GK') return;

      if (b.wz < 0 || b.wz > 1) {
        const throwZ = b.wz < 0 ? 0.005 : 0.995;
        const throwX = Math.max(-PITCH.halfLength + 40, Math.min(PITCH.halfLength - 40, b.wx));
        const takingTeam = b.lastTouchTeam === 0 ? 1 : 0;
        b.owner = null;
        this._startSetPiece('THROW-IN', takingTeam, throwX, throwZ);
        return;
      }

      if (Math.abs(b.wx) >= PITCH.halfLength) {
        const side = b.wx > 0 ? 1 : -1;
        const inGoalMouth = b.wz >= PITCH.goalZMin && b.wz <= PITCH.goalZMax;

        const nearPostDist = Math.min(
          Math.abs(b.wz - PITCH.goalZMin),
          Math.abs(b.wz - PITCH.goalZMax)
        );
        if (
          (nearPostDist < 0.018 && b.wh <= PITCH.goalHeight + 8) ||
          (inGoalMouth && Math.abs(b.wh - PITCH.goalHeight) < 10)
        ) {
          b.owner = null;
          b.wx = side * (PITCH.halfLength - 8);
          b.vx = -b.vx * 0.62;
          b.vh = Math.max(60, -b.vh * 0.5);
          this.sound.postClang();
          this.sound.crowdRoar(1.2);
          return;
        }

        if (inGoalMouth && b.wh < PITCH.goalHeight) {
          this._scoreGoal(side);
          return;
        }

        b.owner = null;
        const defendingTeam =
          (side === 1 && !this.homeAttacksRight) || (side === -1 && this.homeAttacksRight) ? 0 : 1;

        if (b.lastTouchTeam === defendingTeam) {
          const cornerX = side * (PITCH.halfLength - 8);
          const cornerZ = b.wz < 0.5 ? 0.02 : 0.98;
          this._startSetPiece('CORNER KICK', 1 - defendingTeam, cornerX, cornerZ);
        } else {
          const gkX = side * (PITCH.halfLength - 125);
          const gkZ = b.wz < 0.5 ? 0.36 : 0.64;
          this._startSetPiece('GOAL KICK', defendingTeam, gkX, gkZ);
        }
      }
    }

    _scoreGoal(goalSide) {
      const scoringTeam =
        (goalSide === 1 && this.homeAttacksRight) || (goalSide === -1 && !this.homeAttacksRight)
          ? 0
          : 1;

      if (scoringTeam === 0) this.scoreHome++;
      else this.scoreAway++;

      if (goalSide === -1) this.goalNetPulseLeft = 1.0;
      else this.goalNetPulseRight = 1.0;

      let scorer = this.ball.lastTouchPlayer;
      if (!scorer || scorer.team !== scoringTeam) {
        scorer =
          this.players.find((p) => p.team === scoringTeam && p.isCaptain) ||
          this.players.find((p) => p.team === scoringTeam && p.role === 'FWD');
      }

      this.lastGoalTeam = scoringTeam;
      this.lastScorer = scorer;
      this.ball.owner = null;
      this.ball.wx = goalSide * (PITCH.halfLength + 44);
      this.ball.vx = 0;
      this.ball.vz = 0;
      this.ball.vh = 0;
      this.ball.wh = 0;

      this.phase = 'GOAL_CELEBRATION';
      this.phaseTimer = 2.9;
      this.sound.whistle(false);
      this.sound.playGoalJingle();
    }

    _updateGoalCelebration(dt) {
      this.phaseTimer -= dt;
      for (const p of this.players) {
        if (p.team === this.lastGoalTeam && p.role !== 'GK') {
          const dx = 0 - p.wx;
          const dz = (0.5 - p.wz) * 520;
          const d = Math.max(1, Math.hypot(dx, dz));
          if (d > 80) {
            p.wx += (dx / d) * 190 * dt;
            p.wz += ((dz / d) * 190 * dt) / 520;
            p.facingX = dx >= 0 ? 1 : -1;
          }
          p.animPhase += dt * 15;
        }
      }
      this._updateCamera(dt);

      if (this.phaseTimer <= 0) {
        const kickoffTeam = 1 - this.lastGoalTeam;
        this._positionPlayersForKickoff(kickoffTeam);
        this.cameraX = 0;
        this.phase = 'PLAYING';
        this.sound.whistle(false);
      }
    }

    _startSetPiece(kind, teamIdx, wx, wz) {
      this.sound.whistle(false);
      this.phase = 'SET_PIECE';
      this.bannerText = kind;
      this.bannerTimer = 1.6;

      let taker = null;
      let bestD = Infinity;
      for (const p of this.players) {
        if (p.team !== teamIdx) continue;
        if (kind !== 'GOAL KICK' && p.role === 'GK') continue;
        const d = Math.hypot(p.wx - wx, (p.wz - wz) * 520);
        if (d < bestD) {
          bestD = d;
          taker = p;
        }
      }
      if (!taker) taker = this.players.find((p) => p.team === teamIdx);

      taker.wx = wx;
      taker.wz = wz;
      taker.vx = 0;
      taker.vz = 0;

      for (const p of this.players) {
        if (p.id === taker.id) continue;
        const dx = p.wx - wx;
        const dz = (p.wz - wz) * 520;
        const d = Math.hypot(dx, dz);
        if (d < 110 && d > 0.1) {
          p.wx = Math.max(
            -PITCH.halfLength + 30,
            Math.min(PITCH.halfLength - 30, wx + (dx / d) * 115)
          );
          p.wz = Math.max(0.06, Math.min(0.94, wz + ((dz / d) * 115) / 520));
        }
      }

      this.ball.owner = null;
      this.ball.wx = wx;
      this.ball.wz = wz;
      this.ball.wh = kind === 'THROW-IN' ? 48 : 0;
      this.ball.vx = 0;
      this.ball.vz = 0;
      this.ball.vh = 0;

      const attackSign = this._teamAttackSign(teamIdx);
      let defaultDirX = attackSign;
      let defaultDirZ = wz < 0.2 ? 0.65 : wz > 0.8 ? -0.65 : 0;
      if (kind === 'CORNER KICK') {
        defaultDirX = -Math.sign(wx) * 0.45;
        defaultDirZ = wz < 0.5 ? 0.88 : -0.88;
      }
      const nl = Math.hypot(defaultDirX, defaultDirZ) || 1;
      defaultDirX /= nl;
      defaultDirZ /= nl;

      taker.facingX = defaultDirX >= 0 ? 1 : -1;

      const isHuman = !this.isDemo && (teamIdx === 0 || (!this.vsCpu && teamIdx === 1));
      if (teamIdx === 0) this.activeHomeId = taker.id;
      else if (!this.vsCpu) this.activeAwayHumanId = taker.id;

      this.setPiece = {
        kind,
        team: teamIdx,
        taker,
        isHuman,
        dirX: defaultDirX,
        dirZ: defaultDirZ,
        timer: isHuman ? 2.6 : 0.75,
      };

      this.setPieceAim = {
        visible: isHuman,
        wx,
        wz,
        dirX: defaultDirX,
        dirZ: defaultDirZ,
      };
    }

    _updateSetPiece(dt) {
      const sp = this.setPiece;
      if (!sp) {
        this.phase = 'PLAYING';
        return;
      }

      if (sp.isHuman) {
        const move = this._getHumanMoveVector(sp.team);
        if (move.moving) {
          sp.dirX = move.dx;
          sp.dirZ = move.dz;
          if (sp.kind === 'THROW-IN') {
            if (sp.taker.wz < 0.1 && sp.dirZ < 0.2) sp.dirZ = 0.35;
            if (sp.taker.wz > 0.9 && sp.dirZ > -0.2) sp.dirZ = -0.35;
            const l = Math.hypot(sp.dirX, sp.dirZ) || 1;
            sp.dirX /= l;
            sp.dirZ /= l;
          }
          sp.taker.facingX = sp.dirX >= 0 ? 1 : -1;
        }
        this.setPieceAim.dirX = sp.dirX;
        this.setPieceAim.dirZ = sp.dirZ;
      }

      sp.timer -= dt;
      if (sp.timer <= 0) {
        this._executeSetPiece(sp.kind !== 'THROW-IN');
      }
    }

    _executeSetPiece(highDelivery) {
      const sp = this.setPiece;
      if (!sp) return;
      this.setPieceAim.visible = false;

      const isThrow = sp.kind === 'THROW-IN';
      const isCornerOrGoalKick = sp.kind === 'CORNER KICK' || sp.kind === 'GOAL KICK';
      const loft = isThrow ? false : highDelivery || isCornerOrGoalKick;

      if (isThrow) {
        this.ball.wh = 44;
        this.ball.wx = sp.taker.wx + sp.dirX * 16;
        this.ball.wz = Math.max(0.03, Math.min(0.97, sp.taker.wz + sp.dirZ * 0.04));
        this.ball.vx = sp.dirX * 370;
        this.ball.vz = (sp.dirZ * 370) / 520;
        this.ball.vh = 95;
        this.ball.stealCooldown = 0.18;
        this.ball.lastTouchTeam = sp.team;
        this.ball.lastTouchPlayer = sp.taker;
        this.sound.header();
      } else {
        this._kickBall(sp.taker, sp.dirX, sp.dirZ, loft, isCornerOrGoalKick ? 1.05 : 0.95);
      }

      this.setPiece = null;
      this.phase = 'PLAYING';
    }

    _beginTrophyCeremony() {
      this.phase = 'TROPHY_CEREMONY';
      this.setPieceAim.visible = false;
      this.bannerTimer = 0;
      this.ball.owner = null;

      const isDraw = this.scoreHome === this.scoreAway;
      if (isDraw) {
        this.trophyLady = null;
        return;
      }

      this.sound.playTrophyFanfare();
      const winningTeam = this.scoreHome > this.scoreAway ? 0 : 1;
      const losingTeam = 1 - winningTeam;

      for (const p of this.players) {
        if (p.team === losingTeam) {
          p.targetX = (Math.random() - 0.5) * 40;
          p.targetZ = -0.18;
        }
      }

      const winners = this.players.filter((p) => p.team === winningTeam);
      const captain = winners.find((p) => p.isCaptain) || winners[winners.length - 1];
      const linePlayers = winners.filter((p) => p.id !== captain.id);
      linePlayers.sort((a, b) => (a.role === 'GK' ? -1 : b.role === 'GK' ? 1 : 0));

      linePlayers.forEach((p, idx) => {
        p.targetX = -175 + idx * 70;
        p.targetZ = 0.52;
        p.liftingTrophy = false;
      });

      captain.targetX = 36;
      captain.targetZ = 0.16;
      captain.liftingTrophy = false;

      this.trophyLady = {
        wx: -22,
        wz: -0.08,
        targetX: -22,
        targetZ: 0.16,
        walking: true,
        holdingTrophy: true,
        handedOver: false,
        headKey: this.levelConfig.presenterHeadKey || 'trophy_lady',
        captain,
      };
    }

    _updateTrophyCeremony(dt) {
      this.cameraX += (0 - this.cameraX) * Math.min(1, dt * 4.5);

      for (const p of this.players) {
        if (p.targetX === undefined) continue;
        const dx = p.targetX - p.wx;
        const dz = (p.targetZ - p.wz) * 520;
        const d = Math.hypot(dx, dz);
        if (d > 6) {
          p.wx += (dx / d) * 230 * dt;
          p.wz += ((dz / d) * 230 * dt) / 520;
          p.facingX = dx >= 0 ? 1 : -1;
          p.animPhase += dt * 11;
        } else {
          p.wx = p.targetX;
          p.wz = p.targetZ;
          p.facingX = 1;
          if (p.liftingTrophy) {
            p.animPhase += dt * 8;
          }
        }
      }

      if (this.trophyLady) {
        const lady = this.trophyLady;
        const dz = (lady.targetZ - lady.wz) * 520;
        if (Math.abs(dz) > 4) {
          lady.wz += (Math.sign(dz) * 125 * dt) / 520;
          lady.walking = true;
        } else {
          lady.wz = lady.targetZ;
          lady.walking = false;
          const capDist = Math.hypot(
            lady.captain.wx - lady.captain.targetX,
            (lady.captain.wz - lady.captain.targetZ) * 520
          );
          if (!lady.handedOver && capDist < 14) {
            lady.handedOver = true;
            lady.holdingTrophy = false;
            lady.captain.liftingTrophy = true;
            this.sound.crowdRoar(3.0);
          }
        }
      }
    }

    _updateCamera(dt) {
      const maxCam = PITCH.halfLength * (1 + PITCH.flare) - this.renderer.width * 0.36;
      const target = Math.max(-maxCam, Math.min(maxCam, this.ball.wx * 0.96));
      this.cameraX += (target - this.cameraX) * Math.min(1, dt * 7.5);
    }
  }

  NS.FrisoccerGame = FrisoccerGame;
})((window.FRISOCCER = window.FRISOCCER || {}));
