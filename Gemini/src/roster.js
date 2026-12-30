// Frisoccer · Cup Final '83 — Two-Level Cast & Kit Configuration
// Level 1: École du Botzet (B01–B25, modeled from perso-botzet)
// Level 2: Collège St-Michel (S01–S20, modeled from perso-stmichel)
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

  // 7-a-side tactical slots (1 GK + 2 DEF + 2 MID + 2 FWD)
  const FORMATION_SLOTS = [
    { role: 'GK', number: 1, homeX: -0.93, homeZ: 0.50, speed: 1.00, isCaptain: false },
    { role: 'DEF', number: 4, homeX: -0.64, homeZ: 0.30, speed: 1.02, isCaptain: false },
    { role: 'DEF', number: 5, homeX: -0.64, homeZ: 0.72, speed: 1.00, isCaptain: false },
    { role: 'MID', number: 8, homeX: -0.38, homeZ: 0.26, speed: 1.05, isCaptain: false },
    { role: 'MID', number: 6, homeX: -0.40, homeZ: 0.74, speed: 1.02, isCaptain: false },
    { role: 'FWD', number: 10, homeX: -0.18, homeZ: 0.44, speed: 1.07, isCaptain: true },
    { role: 'FWD', number: 9, homeX: -0.15, homeZ: 0.64, speed: 1.06, isCaptain: false },
  ];

  // Complete cast of 25 Level 1 characters (École du Botzet — ordered row-by-row left-to-right)
  NS.BOTZET_CAST = [
    { code: 'B01', defaultName: 'Botzet B01', rowDesc: 'Top row, 1st from left', headKey: 'b01', group: 'student' },
    { code: 'B02', defaultName: 'Botzet B02', rowDesc: 'Top row, 2nd from left', headKey: 'b02', group: 'student' },
    { code: 'B03', defaultName: 'Botzet B03', rowDesc: 'Top row, 3rd from left', headKey: 'b03', group: 'student' },
    { code: 'B04', defaultName: 'Botzet B04', rowDesc: 'Top row, 4th from left', headKey: 'b04', group: 'student' },
    { code: 'B05', defaultName: 'Botzet B05', rowDesc: 'Top row, 5th (glasses)', headKey: 'b05', group: 'student' },
    { code: 'B06', defaultName: 'Botzet B06', rowDesc: 'Top row, 6th from left', headKey: 'b06', group: 'student' },
    { code: 'B07', defaultName: 'Botzet B07', rowDesc: 'Top row, 7th from left', headKey: 'b07', group: 'student' },
    { code: 'B08', defaultName: 'Botzet B08', rowDesc: 'Top row, 8th from left', headKey: 'b08', group: 'student' },
    { code: 'B09', defaultName: 'Botzet B09', rowDesc: 'Middle row, 1st from left', headKey: 'b09', group: 'student' },
    { code: 'B10', defaultName: 'Botzet B10', rowDesc: 'Middle row, 2nd from left', headKey: 'b10', group: 'student' },
    { code: 'B11', defaultName: 'Botzet B11', rowDesc: 'Middle row, 3rd (glasses)', headKey: 'b11', group: 'student' },
    { code: 'B12', defaultName: 'Botzet B12', rowDesc: 'Middle row, 4th from left', headKey: 'b12', group: 'student' },
    { code: 'B13', defaultName: 'Botzet B13', rowDesc: 'Middle row, 5th from left', headKey: 'b13', group: 'student' },
    { code: 'B14', defaultName: 'Botzet B14', rowDesc: 'Middle row, 6th from left', headKey: 'b14', group: 'student' },
    { code: 'B15', defaultName: 'Botzet B15', rowDesc: 'Middle row, 7th from left', headKey: 'b15', group: 'student' },
    { code: 'B16', defaultName: 'Botzet B16', rowDesc: 'Middle row, 8th from left', headKey: 'b16', group: 'student' },
    { code: 'B17', defaultName: 'Botzet B17', rowDesc: 'Middle row, 9th (headband)', headKey: 'b17', group: 'student' },
    { code: 'B18', defaultName: 'Botzet B18', rowDesc: 'Front row, 1st from left', headKey: 'b18', group: 'student' },
    { code: 'B19', defaultName: 'Botzet B19', rowDesc: 'Front row, 2nd from left', headKey: 'b19', group: 'student' },
    { code: 'B20', defaultName: 'Botzet B20', rowDesc: 'Front row, 3rd (glasses)', headKey: 'b20', group: 'student' },
    { code: 'B21', defaultName: 'Botzet B21', rowDesc: 'Front row, 4th from left', headKey: 'b21', group: 'student' },
    { code: 'B22', defaultName: 'Botzet B22', rowDesc: 'Front row, 5th from left', headKey: 'b22', group: 'student' },
    { code: 'B23', defaultName: 'Botzet B23', rowDesc: 'Front row, 6th from left', headKey: 'b23', group: 'student' },
    { code: 'B24', defaultName: 'Botzet B24', rowDesc: 'Front row, 7th from left', headKey: 'b24', group: 'student' },
    { code: 'B25', defaultName: 'Enseignante B25', rowDesc: 'Standing right (teacher)', headKey: 'b25', group: 'teacher' },
  ];

  // Complete cast of 20 Level 2 characters (Collège St-Michel — steps left-to-right S01–S12, front row left-to-right S13–S20)
  NS.STMICHEL_CAST = [
    { code: 'S01', defaultName: 'St-Michel S01', rowDesc: 'Steps, 1st from left (white jacket)', headKey: 's01', group: 'student' },
    { code: 'S02', defaultName: 'St-Michel S02', rowDesc: 'Steps, 2nd from left', headKey: 's02', group: 'student' },
    { code: 'S03', defaultName: 'St-Michel S03', rowDesc: 'Back row, 3rd from left', headKey: 's03', group: 'student' },
    { code: 'S04', defaultName: 'St-Michel S04', rowDesc: 'Steps, 4th (aviator glasses)', headKey: 's04', group: 'student' },
    { code: 'S05', defaultName: 'St-Michel S05', rowDesc: 'Back row, 5th (curly hair)', headKey: 's05', group: 'student' },
    { code: 'S06', defaultName: 'St-Michel S06', rowDesc: 'Steps, 6th (big grin)', headKey: 's06', group: 'student' },
    { code: 'S07', defaultName: 'St-Michel S07', rowDesc: 'Back center, 7th (in front of pillar)', headKey: 's07', group: 'student' },
    { code: 'S08', defaultName: 'St-Michel S08', rowDesc: 'Steps, 8th (blond, white jacket)', headKey: 's08', group: 'student' },
    { code: 'S09', defaultName: 'St-Michel S09', rowDesc: 'Back row, 9th (glasses, dark blazer)', headKey: 's09', group: 'student' },
    { code: 'S10', defaultName: 'St-Michel S10', rowDesc: 'Back row, 10th (smiling)', headKey: 's10', group: 'student' },
    { code: 'S11', defaultName: 'St-Michel S11', rowDesc: 'Steps, 11th (beige jacket)', headKey: 's11', group: 'student' },
    { code: 'S12', defaultName: 'St-Michel S12', rowDesc: 'Back row, 12th (patterned sweater)', headKey: 's12', group: 'student' },
    { code: 'S13', defaultName: 'Prof. S13', rowDesc: 'Front row, 1st from left (white hair)', headKey: 's13', group: 'teacher' },
    { code: 'S14', defaultName: 'Prof. S14', rowDesc: 'Front row, 2nd from left (beard)', headKey: 's14', group: 'teacher' },
    { code: 'S15', defaultName: 'St-Michel S15', rowDesc: 'Front row, 3rd from left (blazer & skirt)', headKey: 's15', group: 'student' },
    { code: 'S16', defaultName: 'Prof. S16', rowDesc: 'Front row, 4th center (mustache, leather jacket)', headKey: 's16', group: 'teacher' },
    { code: 'S17', defaultName: 'Prof. S17', rowDesc: 'Front row, 5th (glasses & striped tie)', headKey: 's17', group: 'teacher' },
    { code: 'S18', defaultName: 'Prof. S18', rowDesc: 'Front row, 6th (tinted glasses, light blazer)', headKey: 's18', group: 'teacher' },
    { code: 'S19', defaultName: 'Prof. S19', rowDesc: 'Front row, 7th (balding, suit & tie)', headKey: 's19', group: 'teacher' },
    { code: 'S20', defaultName: 'Prof. S20', rowDesc: 'Front row, 8th far right (beard, grey suit)', headKey: 's20', group: 'teacher' },
  ];

  NS.LEVELS = {
    1: {
      id: 1,
      shortTitle: 'Level 1: Botzet',
      title: 'LEVEL 1 — ÉCOLE DU BOTZET',
      subtitle: 'Primary School Courtyard • 25 Classmates & Teacher',
      standKey: 'stand_botzet',
      turfBase: '#4E923C',
      bodyScale: 0.92, // slightly more compact primary-school cartoon proportions, big expressive heads!
      headSize: 58,
      defaultCpuLevel: 2,
      homeTeamName: 'FC BOTZET',
      awayTeamName: 'BOTZET RIVALS',
      presenterHeadKey: 'b25', // Botzet teacher presents the Cup at full-time!
      hoardings: [
        { bg: '#F2F5FA', fg: '#2846B8', text: 'ÉCOLE DU BOTZET' },
        { bg: '#202634', fg: '#E6C34A', text: 'C= FRISOCCER' },
        { bg: '#7A3E36', fg: '#FFE3B8', text: 'FRIBOURG • NIVEAU 1' },
        { bg: '#86B9C9', fg: '#1D2B53', text: 'COUR DE RÉCRÉ' },
      ],
      defaultHomeCodes: ['B02', 'B10', 'B11', 'B18', 'B20', 'B23', 'B24'],
      defaultAwayCodes: ['B01', 'B05', 'B06', 'B08', 'B12', 'B17', 'B21'],
    },
    2: {
      id: 2,
      shortTitle: 'Level 2: St-Michel',
      title: 'LEVEL 2 — COLLÈGE ST-MICHEL',
      subtitle: 'College Courtyard Showdown • Classmates vs Professors!',
      standKey: 'stand_stmichel',
      turfBase: '#468738',
      bodyScale: 1.02, // taller college-age cartoon proportions
      headSize: 56,
      defaultCpuLevel: 4,
      homeTeamName: 'FC ST-MICHEL',
      awayTeamName: 'LES PROFESSEURS',
      presenterHeadKey: 'trophy_lady',
      hoardings: [
        { bg: '#F2F5FA', fg: '#1F3A9E', text: 'COLLÈGE ST-MICHEL' },
        { bg: '#202634', fg: '#E6C34A', text: 'C= COMMODORE 64' },
        { bg: '#5C2E35', fg: '#FFE3B8', text: 'FRIBOURG • NIVEAU 2' },
        { bg: '#86B9C9', fg: '#1D2B53', text: 'CUP FINAL 83' },
      ],
      defaultHomeCodes: ['S01', 'S04', 'S06', 'S08', 'S09', 'S10', 'S15'],
      defaultAwayCodes: ['S13', 'S14', 'S16', 'S17', 'S18', 'S19', 'S20'],
    },
  };

  const STORAGE_KEY = 'frisoccer_cupfinal83_cast_v2';

  function loadOverrides() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  NS.getCastForLevel = function getCastForLevel(levelId) {
    const overrides = loadOverrides();
    const base = levelId === 2 ? NS.STMICHEL_CAST : NS.BOTZET_CAST;
    return base.map((c) => {
      const ov = overrides[c.code] || {};
      const name = ov.name || c.defaultName;
      return {
        ...c,
        id: c.code.toLowerCase(),
        name,
        customPhotoDataUrl: ov.customPhotoDataUrl || null,
      };
    });
  };

  NS.buildLevelSquads = function buildLevelSquads(levelId, homeCodesOverride, awayCodesOverride) {
    const lvl = NS.LEVELS[levelId] || NS.LEVELS[1];
    const cast = NS.getCastForLevel(lvl.id);
    const byCode = Object.fromEntries(cast.map((c) => [c.code, c]));

    const homeCodes = (homeCodesOverride && homeCodesOverride.length === 7)
      ? homeCodesOverride
      : lvl.defaultHomeCodes;

    const used = new Set(homeCodes);
    let awayCodes = (awayCodesOverride && awayCodesOverride.length === 7)
      ? awayCodesOverride.filter((c) => !used.has(c))
      : lvl.defaultAwayCodes.filter((c) => !used.has(c));

    for (const c of cast) {
      if (awayCodes.length >= 7) break;
      if (!used.has(c.code) && !awayCodes.includes(c.code) && c.code !== 'B25') {
        awayCodes.push(c.code);
      }
    }

    const toPlayer = (code, slotIdx) => {
      const c = byCode[code] || cast[slotIdx % cast.length];
      const slot = FORMATION_SLOTS[slotIdx];
      return {
        id: c.code.toLowerCase(),
        code: c.code,
        number: slot.number,
        name: c.name,
        shortName: c.name,
        role: slot.role,
        isCaptain: slot.isCaptain,
        isNamedSchoolmate: true,
        headKey: c.headKey,
        customPhotoDataUrl: c.customPhotoDataUrl || null,
        skinTone: '#F4C29F',
        homeX: slot.homeX,
        homeZ: slot.homeZ,
        speed: slot.speed,
      };
    };

    return {
      home: homeCodes.slice(0, 7).map(toPlayer),
      away: awayCodes.slice(0, 7).map(toPlayer),
    };
  };

  NS.shuffleLevelSquads = function shuffleLevelSquads(levelId) {
    const cast = NS.getCastForLevel(levelId).filter((c) => c.code !== 'B25');
    const students = cast.filter((c) => c.group === 'student');
    const teachers = cast.filter((c) => c.group === 'teacher');

    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    if (levelId === 2 && teachers.length >= 7) {
      // Level 2: Shuffle 7 classmates vs the 7 St-Michel professors!
      const homeCodes = shuffle(students).slice(0, 7).map((c) => c.code);
      const awayCodes = shuffle(teachers).slice(0, 7).map((c) => c.code);
      return NS.buildLevelSquads(2, homeCodes, awayCodes);
    }

    const pool = shuffle(cast);
    const homeCodes = pool.slice(0, 7).map((c) => c.code);
    const awayCodes = pool.slice(7, 14).map((c) => c.code);
    return NS.buildLevelSquads(levelId, homeCodes, awayCodes);
  };

  NS.saveCharacterOverride = function saveCharacterOverride(code, { name, customPhotoDataUrl }) {
    try {
      const overrides = loadOverrides();
      overrides[code] = {
        ...(overrides[code] || {}),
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
