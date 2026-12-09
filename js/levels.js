/**
 * Jewel Coloring — High-Detail Pixel-Art Canvases (~28x30 to 30x32, 460–620 jewels)
 * Features crisp 1px dark outlines, multi-tone shading, a spacious 5x10 (50-slot)
 * periwinkle pegboard tray, and region-coherent color-block scrambling matching
 * the clean visual style of the reference.
 */
(function (global) {
  'use strict';

  const LEVELS = [
    {
      id: 1,
      name: 'Ribbon Chibi',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '..............DDDD..........',
        '.............DRRRRD.........',
        '........DDDDDRROORRD........',
        '.......DKKKKDRROORRD........',
        '......DKKKKKKDRRRRRDD.......',
        '.....DKKKPPKKDKRRKKKDD......',
        '.....DKKKPPKKDRRKKRKKD......',
        '.....DKKKKKKKDRRKKRKKD......',
        '......DKKKKKDDKKRRRKKD......',
        '.......DDDDYYYYDKKKKKD......',
        '......DDYYYYYYYYDDDDD.......',
        '.....DYYYYYYYYYYYYYYDD......',
        '....DYYKKYYYYYYYYYYNNND.....',
        '...DYYKKKKYYYYYYYYNNNNND....',
        '...DYDDRRRRYYYYYYNNYYNNND...',
        '..DDDDDDDDDDYYYYNNYYYYNNND..',
        '.DDMMMMMMMMDDYYNNYYYYYYNNND.',
        '.DMMMMMMMMMMMDNNYYYYYYNNNND.',
        '.DMMMMMMMMMMMDNYYYYYYNNNNND.',
        '.DMMMAAMMMMAAMDNYYYYNNNNNND.',
        '.DMMMAAMMMMAAMDDNNNNNNNNNND.',
        '.DMKKMMMMMMKKMMDDNNNNNNNND..',
        '.DMMMMMAAMMMMMMDDNNNNNNND...',
        '..DMMMMMMMMMMMDDNNNNNNDD....',
        '...DDMMMMMMMDDDNNNNNND......',
        '.....DDDDDDDDNNNNNNDD.......',
        '......DYYYYYYNNNNND.........',
        '......DYYYYYYYNNND..........',
        '......DYYYYYYYNNDD..........',
        '......DYYNNYYYYND...........',
        '.......DNNND.DNND...........',
        '.......DDDD..DDDD...........'
      ]
    },
    {
      id: 2,
      name: 'Cozy Shiba',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '...DDDD..............DDDD...',
        '..DOOOOD............DOOOOD..',
        '.DOOKKOOD..........DOOKKOOD.',
        '.DOKKKOOOD..DDDD..DOOOKKKOD.',
        '.DOKKKOOOODDDDDDDDOOOOKKKOD.',
        '.DOKKOOOOOOYYYYYOOOOOOOKKOD.',
        '..DOOOOOOOYYYYYYYOOOOOOOOD..',
        '..DOOOOOOYYYYYYYYYOOOOOOOD..',
        '.DOOOOOOYYYYYYYYYYYOOOOOOOD.',
        '.DOOOOOOYYMMYYYMMYYOOOOOOOD.',
        'DOOOOOOOYMMMMYMMMMYOOOOOOOOD',
        'DOOOOOOOMMMMMMMMMMMOOOOOOOOD',
        'DOOOOOOMMDMMMMMMMDMMOOOOOOOD',
        'DOOOOOMMMDDMMMMMDDMMMOOOOOOD',
        'DOOOOOMKKMMMMMMMMMKKMOOOOOOD',
        'DOOOOOMKKMMMMDDMMMKKMOOOOOOD',
        '.DOOOOMMMMMMDDDDMMMMMOOOOOD.',
        '.DOOOOMMMMMMKKKKMMMMMOOOOOD.',
        '..DOOOMMMMMMKKKKMMMMMOOOOD..',
        '...DDOMMMMMMMMMMMMMMMODDD...',
        '....DDRRRRRRRRRRRRRRRDD.....',
        '...DRRRRRRRRYYYRRRRRRRD.....',
        '...DDNNNNNYYYYYYYNNNNDD.....',
        '....DNNOOOMMMMMMMOOOND......',
        '....DNOOOMMMMMMMMMOOND......',
        '....DNOOOMMMMMMMMMOOND......',
        '.....DNOOMMMMMMMMMOND.......',
        '.....DNNOODDDDDDDONND.......',
        '.....DMMMD.......DMMD.......',
        '......DDD.........DDD.......'
      ]
    },
    {
      id: 3,
      name: 'Sakura Kitty',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '............DDDD............',
        '...........DKKKKD...........',
        '...DDD....DKPPPPKD....DDD...',
        '..DWWWD..DKKPYYPKKD..DWWWD..',
        '.DWWKKWD.DKPPPPPPKD.DWKKWWD.',
        '.DWKKKWWDDDDKKKKDDDDWWKKKWD.',
        '.DWKKKWWWWWWDDDDWWWWWWKKKWD.',
        '.DWKKWWWWWWWWWWWWWWWWWWKKWD.',
        '..DWWNNNWWWWWWWWWWWWNNNWWDD.',
        '.DWWNNNNNWWWWWWWWWWNNNNNWWD.',
        '.DWWNNNNWWWWWWWWWWWWNNNNWWD.',
        'DWWWWWWWWWWWWWWWWWWWWWWWWWWD',
        'DWWWWWDDWWWWWWWWWWWWDDWWWWWD',
        'DWWWWDDDDWWWWWWWWWWDDDDWWWWD',
        'DWWWWDWDDWWWWWWWWWWWDWDDWWWD',
        'DWWWKKWWWWWWWWWWWWWWWWKKWWWD',
        'DWWWKKWWWWWWWAAWWWWWWWKKWWWD',
        '.DWWWWWWWWWWWAAWWWWWWWWWWWD.',
        '..DWWWWWWWWWWWWWWWWWWWWWWDD.',
        '...DDDRRRRRRRRRRRRRRRRDDD...',
        '....DRRRRRRRRYYRRRRRRRRD....',
        '....DKKRRRRRYYYYRRRRRKKD....',
        '....DKKKKKRRYYYYRRKKKKKD....',
        '....DKKKKKKKDDDDKKKKKKKD....',
        '....DKKKKPPPPPPPPPPKKKKD....',
        '....DKKKPPPPPPPPPPPPKKKD.DD.',
        '....DKKKPPDDDDDDDDPPKKKDNWWD',
        '.....DWWWD........DWWWDNWWD.',
        '.....DWWWD........DWWWDNWD..',
        '......DDD..........DDDDDD...'
      ].map(function (r) { return r.length === 28 ? r : r.slice(0, 28); })
    },
    {
      id: 4,
      name: 'Berry Shortcake',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '...........DDDDDD...........',
        '..........DGGGGGGD..........',
        '.........DGGDDDDGGD.........',
        '........DDRRRRRRRRDD........',
        '.......DRRWRRRRRRWRRD.......',
        '.......DRRRRRRRRRRRRD.......',
        '......DDRRRRWRRRRRRRDD......',
        '....DDKKDDRRRRRRRRDDKKDD....',
        '...DKKKKKKDDRRRRDDKKKKKKD...',
        '..DKKKKKKKKDDDDDDKKKKKKKKD..',
        '..DKKWKKKKKKKKKKKKKKKKWKKD..',
        '.DKKKKKKKKKKKKKKKKKKKKKKKKD.',
        '.DKKKMMKKKKKKMMKKKKKKMMKKKD.',
        '.DKKMMMMKKKKMMMMKKKKMMMMKKD.',
        '.DKKMMMMMMMMMMMMMMMMMMMMKKD.',
        '.DMMMDMMMMMMDDDDMMMMMMDMMMD.',
        '.DMMMDDMMMMMKKKKMMMMMDDMMMD.',
        '.DMMKKMMMMMMMMMMMMMMMMKKMMD.',
        '.DMMMMMMMMMMMMMMMMMMMMMMMMD.',
        '.DRRRRRRRRRRRRRRRRRRRRRRRRD.',
        '.DRRMMRRRRRMMRRRRRMMRRRRRRD.',
        '.DMMMMMMMMMMMMMMMMMMMMMMMMD.',
        '.DMMMMMMMMMMMMMMMMMMMMMMMMD.',
        '.DYYYYYYYYYYYYYYYYYYYYYYYYD.',
        '.DYYYYYYYYYYYYYYYYYYYYYYYYD.',
        '.DYYYYYYYYYYYYYYYYYYYYYYYYD.',
        '..DYYYYYYYYYYYYYYYYYYYYYYD..',
        '...DDDDDDDDDDDDDDDDDDDDDD...',
        '.....DBBBBBBBBBBBBBBBBD.....',
        '......DDDDDDDDDDDDDDDD......'
      ]
    },
    {
      id: 5,
      name: 'Boba Milk Tea',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '............DDDD............',
        '...........DKKKKD...........',
        '...........DKWWKD...........',
        '...........DKKKKD...........',
        '...........DKWWKD...........',
        '........DDDDKKKKDDDD........',
        '......DDWWWWWWWWWWWWDD......',
        '.....DWWMMWWWWWWWWMMWWD.....',
        '....DWWMMMWWWWWWWWMMMWWD....',
        '....DWWWWWWWWWWWWWWWWWWDD...',
        '...DDDDDDDDDDDDDDDDDDDDDD...',
        '...DBBBBBBBBBBBBBBBBBBBBD...',
        '....DDDDDDDDDDDDDDDDDDDD....',
        '....DMMMMMMMMMMMMMMMMMMD....',
        '....DMMOOOOOOOMMMMMMMMMD....',
        '....DMOOOOOOOOOOOOOOOOMD....',
        '....DMOOODDOOOOOODDOOOMD....',
        '....DMOOKKOODDDDOOKKOOMD....',
        '....DMOOOOOOODDOOOOOOOMD....',
        '....DMOOOOOOOOOOOOOOOOOD....',
        '.....DOONNNOOOOOONNNOOD.....',
        '.....DOONDDNOOOONDDNOOD.....',
        '.....DOONNNOONNNONNNOOD.....',
        '.....DOOOOOONDDNOOOOOOD.....',
        '.....DONNNNOONNNOONNNOD.....',
        '......DNDDNOOOOOONDDND......',
        '......DNNNNOONNNONNNND......',
        '.......DNNNNNDDNNNNND.......',
        '........DDDDDDDDDDDD........',
        '............................'
      ].filter(function (r) { return r.indexOf('D') !== -1; })
    },
    {
      id: 6,
      name: 'Bamboo Panda',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '..DDDDD..............DDDDD..',
        '.DDDDDDD............DDDDDDD.',
        '.DDDDDDGD..DDDDDD..DDDDDDDD.',
        '.DDDDDDGGDDDDDDDDDDDDDDDDDD.',
        '..DDDDDGGDWWWWWWWWDGGGGDDD..',
        '...DDDDGGWWWWWWWWWWGGGGDD...',
        '....DDGGWWWWWWWWWWWWGGDD....',
        '....DGGWWWWWWWWWWWWWWGGD....',
        '...DGGWWWWWWWWWWWWWWWWGGD...',
        '...DGGWWDDDDWWWWDDDDWWGGD...',
        '...DGGWDDDDDDWWDDDDDDWGGD...',
        '...DGGWDDWWDDWWDDWWDDWGGD...',
        '...DGGWWDDDDWWWWDDDDWWGGD...',
        '...DGGWKKWWWWWDDWWWWWKKGD...',
        '....DGGKKWWWWDDDDWWWWKKD....',
        '....DGGWWWWWWKKKKWWWWWD.....',
        '.....DGGWWWWWWWWWWWWWD......',
        '......DDGRRRRRRRRRRDG.......',
        '.....DDDDGRRYYYYRRRGDD......',
        '....DDDDDDGRRRRRRRGDDDD.....',
        '....DDDDDDDGGWWWWGGDDDDD....',
        '....DDDDDDDDGGWWGGDDDDDD....',
        '.....DDDDDDGGGGGGGGDDDD.....',
        '......DDDDGWWWWWWWWDDD......',
        '......DWWWGWWWWWWWWWWDD.....',
        '......DWWWGWWWWWWWWWWWD.....',
        '......DDDDGWWDDDDWWDDDD.....',
        '.....DDDDDGDD....DDGDDDD....',
        '.....DDDDDDDD....DDDDDDD....',
        '......DDDDDD......DDDDD.....'
      ]
    },
    {
      id: 7,
      name: 'Carrot Bunny',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '.....DDDD..........DDDD.....',
        '....DMMMMD........DMMMMD....',
        '...DMMKKMMD......DMMKKMMD...',
        '...DMKKKKMD......DMKKKKMD...',
        '...DMKKKKMD......DMKKKKMD...',
        '...DMKKKKMD......DMKKKKMD...',
        '...DMMKKMMD......DMMKKMMD...',
        '....DMMMMD..DDDD..DMMMMD....',
        '....DMMMMDDDDDDDDDDMMMMD....',
        '.....DMMMMMMMMMMMMMMMMD.....',
        '....DMMMMMMMMMMMMMMMMMMD....',
        '...DMMMMMMMMMMMMMMMMMMMMD...',
        '...DMMMMDDMMMMMMMMDDMMMMD...',
        '...DMMMMDDMMMMMMMMDDMMMMD...',
        '...DMMKKMMMMMKKMMMMMKKMMD...',
        '...DMMKKMMMMMAAMMMMMKKMMD...',
        '....DMMMMMMMMMMMMMMMMMMD....',
        '.....DDDBBBBBBBBBBBBDDD.....',
        '....DBBBBBBBYYYYBBBBBBBD....',
        '....DBBBBBBYYYYYYBBBBBBB....',
        '....DMMBBBGGYYYYGGBBBMMD....',
        '....DMMMMGGGGGGGGGGMMMMD....',
        '....DMMMMMGGOOOOGGMMMMMD....',
        '....DMMMMMOOOOOOOOOMMMMD....',
        '.....DMMMMOOYOOYOOOMMMD.....',
        '.....DMMMMMOOOOOOOMMMMD.....',
        '......DMMMMMOOOOOMMMMD......',
        '......DMMMD.DOOOD.DMMD......',
        '......DMMMD..DOD..DMMD......',
        '.......DDD....D....DDD......'
      ].map(function (r) { return r.replace('BBBBBBB....', 'BBBBBBBD...'); })
    },
    {
      id: 8,
      name: 'Cozy Ramen',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '..................DDDDDDDD..',
        '...............DDDNNNNNNNND.',
        '............DDDNNNNNNDDDDDD.',
        '.........DDDNNNNNNDDD.......',
        '......DDDNNNNNNDDD..........',
        '.....DNNNNNNDDD..DDDDD......',
        '.....DDDDDDD....DWWWWWD.....',
        '....DDDGGGGD...DWWOOOWWD....',
        '...DGGGGGDDDD..DWOOOOOWD....',
        '..DGGYYYYYYYYDDDWWOOOWWDD...',
        '..DYYYYYYYYYYYYDDWWWWWDKKD..',
        '.DYYYYYWWYYYYYYYYDDDDKKWWKD.',
        '.DYYWYYYYWWYYYYYYYYYKKWWKKD.',
        '.DYYYYYYYYYYYYYYYYYYKKWWKKD.',
        '.DDDDDDDDDDDDDDDDDDDDDDDDDD.',
        '.DRRRRRRRRRRRRRRRRRRRRRRRRD.',
        '.DRRYYRRYYRRYYRRYYRRYYRRYYD.',
        '.DRRRRRRRRRRRRRRRRRRRRRRRRD.',
        '..DRRRRRRRRRRRRRRRRRRRRRRD..',
        '..DRRRRRRYYYYYYYYYYRRRRRRD..',
        '...DRRRRRYYYYYYYYYYRRRRRD...',
        '...DRRRRRRYYYYYYYYRRRRRRD...',
        '....DRRRRRRRRRRRRRRRRRRD....',
        '.....DRRRRRRRRRRRRRRRRD.....',
        '......DDRRRRRRRRRRRRDD......',
        '........DDDDDDDDDDDD........',
        '........DYYYYYYYYYYD........',
        '........DRRRRRRRRRRD........',
        '........DDDDDDDDDDDD........'
      ]
    },
    {
      id: 9,
      name: 'Rainbow Unicorn',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '............DDDD............',
        '...........DYYYYD...........',
        '...........DYOYYD...........',
        '..........DYYYYYYD..........',
        '......DDDDDYYYYYYDDDD.......',
        '.....DKKKKKDDDDDDPPPPD......',
        '....DKKKKKKWWWWWWPPPPPD.....',
        '...DKKKPPPPWWWWWWPPBBBBD....',
        '...DKKPPPPPWWWWWWPBBBBBD....',
        '...DKPPBBBBWWWWWWBBBGGGD....',
        '..DDPBBBBBWWWWWWWWBBGGGD....',
        '..DBBBBBWWWWWDDWWWWBGGGD....',
        '..DBBBBWWWWWDDDDWWWWGGGD....',
        '..DGGGWWWWWWDDDDWWWWGGGD....',
        '..DGGGWWWWKKWWWWKKWWYYGD....',
        '..DYYYWWWWKKWWWWKKWWYYYD....',
        '...DYYYWWWWWWWWWWWWYYYYD....',
        '...DYYYYWWWWWKKWWWYYYYD.....',
        '....DYYYYWWWWWWWWYYYYD......',
        '.....DDKKKKWWWWWWDDDD.......',
        '.....DKKKKKWWWWWWPPPD.......',
        '....DKKKKPPWWWWWWPPPPD......',
        '....DKKKPPPWWWWWWPPBBD......',
        '.....DDPPBBWWWWWWBBBD.......',
        '......DBBBBWWWWWWBBD........',
        '......DWWWWWWWWWWWWD........',
        '......DWWWDDDDDDWWWD........',
        '......DWWWD....DWWWD........',
        '......DYYYD....DYYYD........',
        '.......DDD......DDD.........'
      ]
    },
    {
      id: 10,
      name: 'Cool Pineapple',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '............DDDD............',
        '...........DGGGGD...........',
        '......DDDD.DGGGGD.DDDD......',
        '.....DGGGGDDGGGGDDGGGGD.....',
        '......DGGGGGGGGGGGGGGD......',
        '...DDDDGGGGGGGGGGGGGGDDDD...',
        '..DGGGGGGGGGGGGGGGGGGGGGGD..',
        '...DDDGGGGGGGGGGGGGGGGDDD...',
        '......DDDGGGGGGGGGGDDD......',
        '......DDYYYYYYYYYYYYDD......',
        '.....DYYOYYYYOYYYYOYYYD.....',
        '....DYYOOYYYOOYYYOOYYYYD....',
        '....DYYYYYYYYYYYYYYYYYYD....',
        '...DYYOYYYYOYYYYOYYYYOYYD...',
        '...DYYDDDDDDDDDDDDDDDDYYD...',
        '...DYDDDBBBDDDDDDBBBDDDYD...',
        '...DYDDBBBBDDDDDDBBBBDDYD...',
        '...DYDDDBBBDDDDDDBBBDDDYD...',
        '...DYYDDDDDDDDDDDDDDDDYYD...',
        '...DYYKKYYYYYYYYYYYYKKYYD...',
        '...DYYKKYYYYDDDDYYYYKKYYD...',
        '....DYYYYYYOYYYYOYYYYYYD....',
        '....DYYOOYYYOOYYYOOYYYYD....',
        '.....DYYYYOYYYYOYYYYYYD.....',
        '.....DYYOOYYYYYYOOYYYYD.....',
        '......DYYYYYYYYYYYYYYD......',
        '.......DDYYOYYYYOYYDD.......',
        '........DDYYYYYYYYDD........',
        '..........DDDDDDDD..........'
      ]
    },
    {
      id: 11,
      name: 'Cozy Penguin',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '...........DDDDDD...........',
        '..........DYYYYYYD..........',
        '..........DYYYYYYD..........',
        '........DDDDDDDDDDDD........',
        '.......DRRRRRRRRRRRRD.......',
        '......DRRYYRRRRRRYYRRD......',
        '.....DRRRRRRRRRRRRRRRRD.....',
        '.....DWWWWWWWWWWWWWWWWD.....',
        '.....DDDDDDDDDDDDDDDDDD.....',
        '....DBBBBBBBBBBBBBBBBBBD....',
        '...DBBBBBWWWWWWWWWWBBBBBD...',
        '...DBBBBWWWWWWWWWWWWBBBBD...',
        '..DBBBBWWWDWWWWWWWDWWBBBBD..',
        '..DBBBBWWWDDWWWWDDWWWBBBBD..',
        '..DBBBBWWKKWOOOOOWKKWBBBBD..',
        '..DBBBBWWKKWWOOOWWKKWBBBBD..',
        '...DBBBBWWWWWWWWWWWWBBBBD...',
        '...DDRRRRRRRRRRRRRRRRRRDD...',
        '..DRRRRRRYYYYYYYYYYRRRRRRD..',
        '..DRRRRRRRRRRRRRRRRRRRRRRD..',
        '.DBBDDDDDWWWWWWWWWWDDDDDBBD.',
        '.DBBBBBDWWWWWWWWWWWWDBBBBBD.',
        '.DBBBBBDWWWWWWWWWWWWDBBBBBD.',
        '..DBBBBDWWWWWWWWWWWWDBBBBD..',
        '...DBBBDWWWWWWWWWWWWDBBBD...',
        '....DDDDWWWWWWWWWWWWDDDD....',
        '.....DBBBWWWWWWWWWWBBBD.....',
        '.....DOOOODDDDDDDDOOOOD.....',
        '....DOOOOOOD....DOOOOOOD....',
        '.....DDDDDD......DDDDDD.....'
      ]
    },
    {
      id: 12,
      name: 'Storybook Castle',
      trayCols: 10,
      trayRows: 5,
      grid: [
        '.............DD.............',
        '............DYYD............',
        '............DYYYD...........',
        '............DYYD............',
        '............DDDD............',
        '...........DKKKKD...........',
        '..........DKKKKKKD..........',
        '...DD....DKKKKKKKKD....DD...',
        '..DYYD..DKKKKKKKKKKD..DYYD..',
        '..DDDD..DDDDDDDDDDDD..DDDD..',
        '.DBBBBD..DPPPPPPPPD..DBBBBD.',
        'DBBBBBBD.DPPMMMMPPD.DBBBBBBD',
        'DDDDDDDD.DPPMBBMPPD.DDDDDDDD',
        '.DPPPPD..DPPMBBMPPD..DPPPPD.',
        '.DPMMPDDDDPPPMMPPPDDDDPMMPD.',
        '.DPMBPPPPPPPPPPPPPPPPPPBMPD.',
        '.DPPPPPPPPPPPPPPPPPPPPPPPPD.',
        '.DPPMMMMPPPPMMMMPPPPMMMMPPD.',
        '.DPPMBBMPPPPMBBMPPPPMBBMPPD.',
        '.DPPPPPPPPPPPPPPPPPPPPPPPPD.',
        '.DPPPPPPPPDDDDDDDDPPPPPPPPD.',
        '.DPPPPPPPDNNNNNNNNDPPPPPPPD.',
        '.DPPMMPPPDNDDNNDDNDPPPMMPPD.',
        '.DPPMMPPPDNNNNNNNNDPPPMMPPD.',
        '.DPPPPPPPDNNNNYNNNDPPPPPPPD.',
        '.DPPPPPPPDNNNNNNNNDPPPPPPPD.',
        'GGGGGGGGGDNNNNNNNNGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        '.GGGGGGYYYYYYYYYYYYGGGGGGGG.',
        '..GGGGGGGGGGGGGGGGGGGGGGGG..'
      ]
    }
  ];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function get8WayNeighbors(cells, rows, cols, r, c) {
    const dirs = [
      [-1, -1], [-1, 0], [-1, 1],
      [0, -1],           [0, 1],
      [1, -1],  [1, 0],  [1, 1]
    ];
    const out = [];
    for (let i = 0; i < dirs.length; i++) {
      const nr = r + dirs[i][0];
      const nc = c + dirs[i][1];
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && cells[nr][nc]) {
        out.push(cells[nr][nc]);
      }
    }
    return out;
  }

  /**
   * Region-Coherent Color-Block Scrambler:
   * Groups target cells by their connected pixel-art regions (face, hair, bow,
   * outline, outfit) and assigns cohesive non-matching jewel colors to each region
   * (just like the reference screenshot: e.g., yellow jewels across the cream face,
   * cream jewels along the dark outline, navy jewels across the yellow hair!) while
   * preserving 100% exact total color counts.
   */
  function buildLevelState(levelDef, seedOffset) {
    const rows = levelDef.grid.length;
    const cols = levelDef.grid[0].length;
    const rng = mulberry32(levelDef.id * 7919 + 313 + (seedOffset || 0));

    const cells = [];
    const activeCells = [];
    const targetCounts = {};
    const remainingPool = {};

    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const ch = levelDef.grid[r][c];
        if (ch && ch !== '.' && global.JewelGems.GEM_TYPES[ch]) {
          const cell = {
            r: r,
            c: c,
            target: ch,
            current: null,
            locked: false
          };
          row.push(cell);
          activeCells.push(cell);
          targetCounts[ch] = (targetCounts[ch] || 0) + 1;
          remainingPool[ch] = (remainingPool[ch] || 0) + 1;
        } else {
          row.push(null);
        }
      }
      cells.push(row);
    }

    // 1. Decompose the mosaic into connected 8-way target-color regions (BFS ordered)
    const visited = new Set();
    const regionsByTarget = {};
    for (let i = 0; i < activeCells.length; i++) {
      const start = activeCells[i];
      if (visited.has(start)) continue;
      const tColor = start.target;
      const q = [start];
      visited.add(start);
      const region = [];
      while (q.length > 0) {
        const cur = q.shift();
        region.push(cur);
        const nbrs = get8WayNeighbors(cells, rows, cols, cur.r, cur.c);
        for (let n = 0; n < nbrs.length; n++) {
          const nb = nbrs[n];
          if (!visited.has(nb) && nb.target === tColor) {
            visited.add(nb);
            q.push(nb);
          }
        }
      }
      if (!regionsByTarget[tColor]) regionsByTarget[tColor] = [];
      regionsByTarget[tColor].push(region);
    }

    // 2. Order target colors largest-first so big regions get crisp cohesive swaps
    const colorsDesc = Object.keys(targetCounts).sort(function (a, b) {
      return targetCounts[b] - targetCounts[a];
    });

    // Build a cyclic preferred donor map (largest -> second largest -> ... -> largest)
    // so main regions cleanly swap colors (e.g., Face <-> Hair <-> Outline)
    const preferredDonorOrder = {};
    for (let i = 0; i < colorsDesc.length; i++) {
      const list = [];
      for (let step = 1; step < colorsDesc.length; step++) {
        list.push(colorsDesc[(i + step) % colorsDesc.length]);
      }
      preferredDonorOrder[colorsDesc[i]] = list;
    }

    // 3. Assign cohesive donor blocks to each target color's regions
    for (let ci = 0; ci < colorsDesc.length; ci++) {
      const tColor = colorsDesc[ci];
      const regions = regionsByTarget[tColor] || [];
      // Sort regions largest first within this color
      regions.sort(function (a, b) { return b.length - a.length; });

      // Flatten cells in region-contiguous order
      const orderedCells = [];
      for (let rIdx = 0; rIdx < regions.length; rIdx++) {
        for (let k = 0; k < regions[rIdx].length; k++) {
          orderedCells.push(regions[rIdx][k]);
        }
      }

      const donors = preferredDonorOrder[tColor];
      let ptr = 0;

      // Fill sequentially from preferred non-matching donors so each region forms clean blocks
      for (let d = 0; d < donors.length && ptr < orderedCells.length; d++) {
        const donor = donors[d];
        while (remainingPool[donor] > 0 && ptr < orderedCells.length) {
          orderedCells[ptr].current = donor;
          remainingPool[donor]--;
          ptr++;
        }
      }

      // Fallback if any cells remain (only if one color > 50% of mosaic)
      while (ptr < orderedCells.length && remainingPool[tColor] > 0) {
        orderedCells[ptr].current = tColor;
        remainingPool[tColor]--;
        ptr++;
      }
    }

    // 4. Clean up any accidental self-matches via clean swaps
    for (let i = 0; i < activeCells.length; i++) {
      const a = activeCells[i];
      if (a.current === a.target) {
        for (let j = 0; j < activeCells.length; j++) {
          const b = activeCells[j];
          if (b !== a && b.current !== a.target && a.current !== b.target) {
            const tmp = a.current;
            a.current = b.current;
            b.current = tmp;
            break;
          }
        }
      }
    }

    activeCells.forEach(function (cell) {
      if (cell.current === cell.target) {
        cell.locked = true;
      }
    });

    const trayCols = levelDef.trayCols || 10;
    const trayRows = levelDef.trayRows || 5;

    return {
      levelDef: levelDef,
      rows: rows,
      cols: cols,
      cells: cells,
      activeCells: activeCells,
      tray: [],
      trayCols: trayCols,
      trayRows: trayRows,
      trayCapacity: trayCols * trayRows,
      moves: 0,
      completed: false,
      stuck: false
    };
  }

  /**
   * Flood-fill (8-way: orthogonal + diagonal) from startCell to collect all connected
   * adjacent misplaced jewels of the exact same color, ordered by BFS distance.
   */
  function getConnectedCluster(state, startCell) {
    if (!startCell || startCell.locked || !startCell.current) return [];
    const targetColor = startCell.current;
    const queue = [startCell];
    const visited = new Set([startCell]);
    const cluster = [];

    while (queue.length > 0) {
      const cur = queue.shift();
      cluster.push(cur);
      const nbrs = get8WayNeighbors(state.cells, state.rows, state.cols, cur.r, cur.c);
      for (let i = 0; i < nbrs.length; i++) {
        const nb = nbrs[i];
        if (!visited.has(nb) && !nb.locked && nb.current === targetColor) {
          visited.add(nb);
          queue.push(nb);
        }
      }
    }
    return cluster;
  }

  /**
   * Flood-fill (8-way: orthogonal + diagonal) from startCell to collect only the
   * connected empty spaces of the exact same target color, ordered by BFS distance.
   */
  function getConnectedEmptyCluster(state, startCell) {
    if (!startCell || startCell.locked || startCell.current !== null) return [];
    const targetColor = startCell.target;
    const queue = [startCell];
    const visited = new Set([startCell]);
    const cluster = [];

    while (queue.length > 0) {
      const cur = queue.shift();
      cluster.push(cur);
      const nbrs = get8WayNeighbors(state.cells, state.rows, state.cols, cur.r, cur.c);
      for (let i = 0; i < nbrs.length; i++) {
        const nb = nbrs[i];
        if (!visited.has(nb) && !nb.locked && nb.current === null && nb.target === targetColor) {
          visited.add(nb);
          queue.push(nb);
        }
      }
    }
    return cluster;
  }

  global.JewelLevels = {
    LEVELS: LEVELS,
    buildLevelState: buildLevelState,
    getConnectedCluster: getConnectedCluster,
    getConnectedEmptyCluster: getConnectedEmptyCluster
  };
})(window);
