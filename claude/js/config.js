// Frisoccer - shared constants, difficulty settings, levels and squads.
//
// Every person has an id made of the photo and a number: "botzet-21" is
// number 21 on the Botzet class photo. His head is assets/heads/botzet-21.png.
// To name someone, add a line to FS.NAMES below. To change who plays, edit the
// "home" and "away" lists of a level (see README.md).
window.FS = window.FS || {};
(function (FS) {
  'use strict';

  FS.VERSION = '1.1.0';

  // Logical screen size (the canvas is scaled to the window).
  FS.VW = 960;
  FS.VH = 540;

  // Pitch size in world units: x runs along the pitch, y across it.
  FS.L = 2000;
  FS.W = 640;
  FS.GOAL = { y0: 210, y1: 430, h: 110, depth: 64 };

  // Real seconds per half.
  FS.HALF_SECONDS = 120;

  // Computer opponent settings per difficulty.
  //  speed: running speed factor      react: keeper reaction time (s)
  //  aim:   shooting error (units)    steal: chance to win the ball on contact
  //  dive:  keeper dive speed         slide: slide tackles per second when close
  //  cover: a second defender helps   shot: shooting power factor
  FS.DIFFICULTIES = [
    { name: 'EASY',   speed: 0.80, react: 0.22, aim: 100, steal: 0.26, dive: 370, slide: 0.25, cover: false, shot: 0.8 },
    { name: 'NORMAL', speed: 0.87, react: 0.20, aim: 60,  steal: 0.38, dive: 390, slide: 0.8,  cover: true,  shot: 0.9 },
    { name: 'HARD',   speed: 0.97, react: 0.12, aim: 40,  steal: 0.50, dive: 460, slide: 1.5,  cover: true,  shot: 0.95 }
  ];

  // Settings for the team-mates and keeper the computer runs on your side.
  FS.HOME_AI = { speed: 0.9, react: 0.15, aim: 55, steal: 0.35, dive: 440, slide: 0.6, cover: true, shot: 0.95 };

  // Who is who. Without an entry a player is shown as "Botzet 21".
  //   'botzet-21': 'First name Surname',
  // The label above a player's head is his surname; two people with the same
  // surname on one photo get "First name S." instead. To choose the label
  // yourself, write { name: 'Maria Jesus', tag: 'Maria Jesus' }.
  FS.NAMES = {
    // Botzet, back row
    'botzet-01': 'Eva Thurner',
    'botzet-02': 'Antonio Rodriguez',
    'botzet-03': 'Martine Rumo',
    'botzet-04': 'Vincent Olivieri',
    'botzet-05': { name: 'Maria Jesus', tag: 'Maria Jesus' },
    'botzet-06': 'Jean-Luc Racheter',
    'botzet-07': 'Mireille Sapin',
    'botzet-08': 'Roger Lepore',
    // Botzet, middle row
    'botzet-10': 'Angelo Mandia',
    'botzet-11': 'Jean-Daniel Walther',
    'botzet-12': 'Vincent Salvatico',
    'botzet-13': 'Christian Piller',
    'botzet-14': 'Jeanne Cléro',
    'botzet-15': 'Joseph Ayuso',
    'botzet-16': 'Chantal Perroulaz',
    'botzet-17': 'Antonio Paglialonga',
    'botzet-18': 'Aurora Ramirez',
    // Botzet, front row
    'botzet-19': 'Philippe Noth',
    'botzet-20': 'Pascal Perroulaz',
    'botzet-21': 'Patrick Monney',
    'botzet-22': { name: 'Maria Asuncion', tag: 'Maria Asuncion' },
    'botzet-23': 'Christophe Piller',
    'botzet-24': 'Alessandro Rao',
    'botzet-25': 'Maurice Novelli',
    // St-Michel, the class (a first name that is not known is simply left out)
    'stmichel-01': 'Laurent Loutan',
    'stmichel-02': 'Jérôme Joliat',
    'stmichel-03': 'Jean-Luc Baechler',
    'stmichel-04': 'Patrick Monney',
    'stmichel-05': 'Laurent Aebischer',
    'stmichel-06': 'Patrick Mouret',
    'stmichel-07': 'Jean-Luc Mottas',
    'stmichel-08': 'Chambettaz',
    'stmichel-10': 'Laurent Aebi',
    'stmichel-11': 'Alain Schorderet',
    'stmichel-12': 'Philippe Noth'
  };

  // A level: a place, two kits and two squads taken from one photo.
  // Squad order: keeper, 2 defenders, 2 midfielders, 2 forwards.
  // "home" is the team you play.
  const LEVELS = [
    {
      key: 'botzet', label: 'LEVEL 1', name: 'BOTZET', photo: 'Botzet',
      home: { name: 'BOTZET', short: 'BOT', squad: [22, 23, 24, 20, 21, 19, 25],
              kit: { shirt: '#e03131', stripe: null, shorts: '#f5f3ea', socks: '#e03131', keeper: '#2f9e44' } },
      away: { name: 'MIDDLE ROW', short: 'MID', squad: [10, 11, 12, 13, 14, 15, 16],
              kit: { shirt: '#74c0fc', stripe: null, shorts: '#1c3d7a', socks: '#74c0fc', keeper: '#f08c00' } }
    },
    {
      key: 'stmichel', label: 'LEVEL 2', name: 'ST-MICHEL', photo: 'St-Michel',
      home: { name: 'ST-MICHEL', short: 'STM', squad: [10, 11, 1, 4, 2, 12, 6],
              kit: { shirt: '#f5f3ea', stripe: '#1d1d24', shorts: '#1d1d24', socks: '#f5f3ea', keeper: '#f2b705' } },
      away: { name: 'FRONT ROW', short: 'FRO', squad: [13, 14, 15, 16, 17, 18, 20],
              kit: { shirt: '#d9a45b', stripe: null, shorts: '#4a2f1b', socks: '#d9a45b', keeper: '#7048e8' } }
    }
  ];

  const DEFAULT_SKIN = '#f0c08a';

  function entry(id) {
    const e = FS.NAMES[id];
    return !e ? null : (typeof e === 'string' ? { name: e } : e);
  }

  function surnameOf(name) {
    const parts = name.split(' ');
    return parts.length > 1 ? parts[parts.length - 1] : '';
  }

  // How many people on one photo share each surname.
  function surnameCounts(level) {
    const counts = {};
    for (const id in FS.NAMES) {
      if (id.indexOf(level.key + '-') !== 0) continue;
      const e = entry(id);
      if (e.tag) continue;
      const s = surnameOf(e.name);
      if (s) counts[s] = (counts[s] || 0) + 1;
    }
    return counts;
  }

  function person(level, n, counts) {
    const id = level.key + '-' + (n < 10 ? '0' : '') + n;
    const e = entry(id);
    const skins = FS.SKINS || {};
    const p = { id: id, head: id, named: !!e, skin: skins[id] || DEFAULT_SKIN, first: '', last: '' };
    if (!e) {
      p.name = level.photo + ' ' + n;
      p.tag = 'No ' + n;
      return p;
    }
    p.name = e.name;
    if (e.tag) { p.tag = e.tag; return p; }       // label chosen by hand
    p.last = surnameOf(e.name);
    p.first = p.last ? e.name.slice(0, e.name.length - p.last.length - 1) : e.name;
    p.tag = !p.last ? e.name : (counts[p.last] > 1 ? p.first + ' ' + p.last[0] + '.' : p.last);
    return p;
  }

  function team(level, side) {
    const counts = surnameCounts(level);
    return {
      name: side.name, short: side.short,
      kit: Object.assign({ skin: DEFAULT_SKIN }, side.kit),
      players: side.squad.map(function (n) { return person(level, n, counts); })
    };
  }

  FS.STAGES = LEVELS.map(function (lv) {
    return { key: lv.key, label: lv.label, name: lv.name, teams: [team(lv, lv.home), team(lv, lv.away)] };
  });

  // The two teams of the level being played; main.js switches this.
  FS.TEAMS = FS.STAGES[0].teams;
})(window.FS);
