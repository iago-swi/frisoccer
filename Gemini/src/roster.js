// Frisoccer · Cup Final '83 — Squad & Kit Configuration
// Public roster uses first names and surname initials only (see ../AGENTS.md).
// Loaded as a classic script so Gemini/index.html works directly over file:// and HTTP.

(function (NS) {
  'use strict';

  NS.C64_KITS = [
    {
      id: 'red',
      name: 'Red',
      shirt: '#D63229',
      shirtActive: '#FF5B52',
      collar: '#FFE3DE',
      shorts: '#16181F',
      socks: '#D63229',
      stripe: '#FFFFFF',
      scoreText: '#FF5B52',
    },
    {
      id: 'yellow',
      name: 'Yellow',
      shirt: '#E8BE25',
      shirtActive: '#FFE55C',
      collar: '#222530',
      shorts: '#16181F',
      socks: '#E8BE25',
      stripe: '#16181F',
      scoreText: '#FFE55C',
    },
    {
      id: 'blue',
      name: 'Blue',
      shirt: '#2E57D9',
      shirtActive: '#5E8BFF',
      collar: '#E6EEFF',
      shorts: '#16181F',
      socks: '#2E57D9',
      stripe: '#FFFFFF',
      scoreText: '#6893FF',
    },
    {
      id: 'grey',
      name: 'Grey',
      shirt: '#828A99',
      shirtActive: '#B4BECE',
      collar: '#16181F',
      shorts: '#16181F',
      socks: '#828A99',
      stripe: '#FFFFFF',
      scoreText: '#C2CBD9',
    },
    {
      id: 'white',
      name: 'White',
      shirt: '#DCE3EE',
      shirtActive: '#FFFFFF',
      collar: '#222836',
      shorts: '#16181F',
      socks: '#DCE3EE',
      stripe: '#222836',
      scoreText: '#FFFFFF',
    },
    {
      id: 'orange',
      name: 'Orange',
      shirt: '#E36B1E',
      shirtActive: '#FF984F',
      collar: '#FFF0E3',
      shorts: '#16181F',
      socks: '#E36B1E',
      stripe: '#16181F',
      scoreText: '#FF984F',
    },
  ];

  // 7-a-side formation matching C64 International Soccer (1 GK + 6 outfield players)
  NS.DEFAULT_HOME_SQUAD = [
    {
      id: 'home_gk',
      number: 1,
      name: 'Keeper #1',
      shortName: '#1 Keeper',
      role: 'GK',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'keeper',
      skinTone: '#F4C29F',
      homeX: -0.93,
      homeZ: 0.50,
      speed: 1.0,
    },
    {
      id: 'patrick_m4',
      number: 4,
      name: 'Patrick M.',
      shortName: '#4 Patrick M.',
      role: 'DEF',
      isCaptain: false,
      isNamedSchoolmate: true,
      headKey: 'patrick_m4',
      skinTone: '#F5C3A2',
      homeX: -0.64,
      homeZ: 0.30,
      speed: 1.02,
    },
    {
      id: 'home_def2',
      number: 5,
      name: 'Player #5',
      shortName: '#5 Player',
      role: 'DEF',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'generic_1',
      skinTone: '#F1BE9B',
      homeX: -0.64,
      homeZ: 0.72,
      speed: 0.98,
    },
    {
      id: 'pascal_p',
      number: 8,
      name: 'Pascal P.',
      shortName: '#8 Pascal P.',
      role: 'MID',
      isCaptain: false,
      isNamedSchoolmate: true,
      headKey: 'pascal_p',
      skinTone: '#F3C19E',
      homeX: -0.38,
      homeZ: 0.26,
      speed: 1.05,
    },
    {
      id: 'home_mid2',
      number: 6,
      name: 'Player #6',
      shortName: '#6 Player',
      role: 'MID',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'generic_2',
      skinTone: '#EAB592',
      homeX: -0.40,
      homeZ: 0.74,
      speed: 0.99,
    },
    {
      id: 'philippe_n',
      number: 10,
      name: 'Philippe N.',
      shortName: '#10 Philippe N.',
      role: 'FWD',
      isCaptain: true,
      isNamedSchoolmate: true,
      headKey: 'philippe_n',
      skinTone: '#F4C29F',
      homeX: -0.18,
      homeZ: 0.44,
      speed: 1.07,
    },
    {
      id: 'patrick_m9',
      number: 9,
      name: 'Patrick M.',
      shortName: '#9 Patrick M.',
      role: 'FWD',
      isCaptain: false,
      isNamedSchoolmate: true,
      headKey: 'patrick_m9',
      skinTone: '#F6C6A4',
      homeX: -0.15,
      homeZ: 0.64,
      speed: 1.06,
    },
  ];

  NS.DEFAULT_AWAY_SQUAD = [
    {
      id: 'away_gk',
      number: 1,
      name: 'Rival GK',
      shortName: '#1 Keeper',
      role: 'GK',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'keeper',
      skinTone: '#EBB794',
      homeX: -0.93,
      homeZ: 0.50,
      speed: 1.0,
    },
    {
      id: 'away_def1',
      number: 2,
      name: 'Rival #2',
      shortName: 'Rival #2',
      role: 'DEF',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'rival_1',
      skinTone: '#F3C19E',
      homeX: -0.64,
      homeZ: 0.30,
      speed: 1.0,
    },
    {
      id: 'away_def2',
      number: 3,
      name: 'Rival #3',
      shortName: 'Rival #3',
      role: 'DEF',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'generic_2',
      skinTone: '#E9B28E',
      homeX: -0.64,
      homeZ: 0.72,
      speed: 1.0,
    },
    {
      id: 'away_mid1',
      number: 7,
      name: 'Rival #7',
      shortName: 'Rival #7',
      role: 'MID',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'rival_2',
      skinTone: '#F2C09D',
      homeX: -0.38,
      homeZ: 0.28,
      speed: 1.0,
    },
    {
      id: 'away_mid2',
      number: 6,
      name: 'Rival #6',
      shortName: 'Rival #6',
      role: 'MID',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'generic_1',
      skinTone: '#F4C4A1',
      homeX: -0.40,
      homeZ: 0.72,
      speed: 1.0,
    },
    {
      id: 'away_fwd1',
      number: 10,
      name: 'Rival Capt.',
      shortName: 'Rival Capt.',
      role: 'FWD',
      isCaptain: true,
      isNamedSchoolmate: false,
      headKey: 'rival_2',
      skinTone: '#F1BE9B',
      homeX: -0.18,
      homeZ: 0.44,
      speed: 1.02,
    },
    {
      id: 'away_fwd2',
      number: 11,
      name: 'Rival #11',
      shortName: 'Rival #11',
      role: 'FWD',
      isCaptain: false,
      isNamedSchoolmate: false,
      headKey: 'rival_1',
      skinTone: '#F5C4A2',
      homeX: -0.15,
      homeZ: 0.64,
      speed: 1.01,
    },
  ];

  const STORAGE_KEY = 'frisoccer_cupfinal83_roster_v1';

  NS.makeShortName = function makeShortName(fullName, number) {
    const clean = fullName.trim().slice(0, 16);
    return number ? `#${number} ${clean}` : clean;
  };

  NS.loadSquads = function loadSquads() {
    const home = NS.DEFAULT_HOME_SQUAD.map((p) => ({ ...p }));
    const away = NS.DEFAULT_AWAY_SQUAD.map((p) => ({ ...p }));
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const overrides = JSON.parse(raw);
        for (const p of [...home, ...away]) {
          if (overrides[p.id]) {
            if (overrides[p.id].name) {
              p.name = overrides[p.id].name;
              p.shortName = NS.makeShortName(overrides[p.id].name, p.number);
            }
            if (overrides[p.id].customPhotoDataUrl) {
              p.customPhotoDataUrl = overrides[p.id].customPhotoDataUrl;
            }
          }
        }
      }
    } catch (_) {}
    return { home, away };
  };

  NS.savePlayerOverride = function savePlayerOverride(playerId, { name, customPhotoDataUrl }) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const overrides = raw ? JSON.parse(raw) : {};
      overrides[playerId] = {
        ...(overrides[playerId] || {}),
        ...(name !== undefined ? { name } : {}),
        ...(customPhotoDataUrl !== undefined ? { customPhotoDataUrl } : {}),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    } catch (_) {}
  };

  NS.resetSquadOverrides = function resetSquadOverrides() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  };
})((window.FRISOCCER = window.FRISOCCER || {}));
