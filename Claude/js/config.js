// Frisoccer - shared constants, difficulty levels and team rosters.
// To change a player: edit his name here and drop a PNG with the same
// "head" name into assets/heads/ (see README.md).
window.FS = window.FS || {};
(function (FS) {
  'use strict';

  FS.VERSION = '1.0.0';

  // Logical screen size (the canvas is scaled to the window).
  FS.VW = 960;
  FS.VH = 540;

  // Pitch size in world units: x runs along the pitch, y across it.
  FS.L = 2000;
  FS.W = 640;
  FS.GOAL = { y0: 210, y1: 430, h: 110, depth: 64 };

  // Real seconds per half.
  FS.HALF_SECONDS = 120;

  // Computer opponent settings per difficulty level.
  //  speed: running speed factor      react: keeper reaction time (s)
  //  aim:   shooting error (units)    steal: chance to win the ball on contact
  //  dive:  keeper dive speed         slide: slide tackles per second when close
  //  cover: a second defender helps  shot: shooting power factor
  FS.LEVELS = [
    { name: 'EASY',   speed: 0.80, react: 0.22, aim: 100, steal: 0.26, dive: 370, slide: 0.25, cover: false, shot: 0.8 },
    { name: 'NORMAL', speed: 0.87, react: 0.20, aim: 60,  steal: 0.38, dive: 390, slide: 0.8,  cover: true,  shot: 0.9 },
    { name: 'HARD',   speed: 0.97, react: 0.12, aim: 40,  steal: 0.50, dive: 460, slide: 1.5,  cover: true,  shot: 0.95 }
  ];

  // Settings for the team-mates and keeper the computer runs on your side.
  FS.HOME_AI = { speed: 0.9, react: 0.15, aim: 55, steal: 0.35, dive: 440, slide: 0.6, cover: true, shot: 0.95 };

  // Player order in every team: keeper, 2 defenders, 2 midfielders, 2 forwards.
  FS.TEAMS = [
    {
      name: 'FRISOCCER', short: 'FRI',
      kit: { shirt: '#f5f3ea', stripe: '#1d1d24', shorts: '#1d1d24', socks: '#f5f3ea', keeper: '#f2b705', skin: '#f0c08a' },
      players: [
        { name: 'Keeper',           tag: 'Keeper',     head: 'home-keeper' },
        { name: 'Defender 1',       tag: 'Defender 1', head: 'home-defender-1' },
        { name: 'Defender 2',       tag: 'Defender 2', head: 'home-defender-2' },
        { name: 'Patrick Monney',   tag: 'Monney',     head: 'patrick-monney' },
        { name: 'Pascal Perroulaz', tag: 'Perroulaz',  head: 'pascal-perroulaz' },
        { name: 'Philippe Noth',    tag: 'Noth',       head: 'philippe-noth' },
        { name: 'Patrick Mouret',   tag: 'Mouret',     head: 'patrick-mouret' }
      ]
    },
    {
      name: 'RIVALS', short: 'RIV',
      kit: { shirt: '#e8590c', stripe: null, shorts: '#1c3d7a', socks: '#e8590c', keeper: '#22b8cf', skin: '#e8b27c' },
      players: [
        { name: 'Rival 1',      tag: 'Rival 1', head: 'rival-1' },
        { name: 'Rival 2',      tag: 'Rival 2', head: 'rival-2' },
        { name: 'Rival 3',      tag: 'Rival 3', head: 'rival-3' },
        { name: 'Rival 4',      tag: 'Rival 4', head: 'rival-4' },
        { name: 'Rival 5',      tag: 'Rival 5', head: 'rival-5' },
        { name: 'Rival 6',      tag: 'Rival 6', head: 'rival-6', skin: '#8d5a3b' },
        { name: 'Rival 7',      tag: 'Rival 7', head: 'rival-7' }
      ]
    }
  ];
})(window.FS);
