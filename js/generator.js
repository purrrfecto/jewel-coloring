/**
 * Jewel Coloring — Dynamic Pixel-Art Level Generators (100% Client-Side)
 * 1. Procedural Pixel-Art Archetypes (Chibi Critters, Kawaii Treats, Butterflies/Flowers, Castles/Rockets)
 * 2. Emoji-to-Pixel-Art Auto-Generator (60+ recognizable subjects, despeckled & outlined)
 * 3. Custom Image-to-Level Importer (converts any user photo/sprite into a playable jewel canvas)
 */
(function (global) {
  'use strict';

  const EMOJI_BANK = [
    { ch: '🦊', name: 'Pixel Fox' },
    { ch: '🐸', name: 'Happy Frog' },
    { ch: '🍓', name: 'Sweet Berry' },
    { ch: '🦖', name: 'Tiny Dino' },
    { ch: '🐙', name: 'Cute Octopus' },
    { ch: '🍩', name: 'Glazed Donut' },
    { ch: '🌻', name: 'Golden Sunflower' },
    { ch: '🚀', name: 'Space Rocket' },
    { ch: '🐳', name: 'Ocean Whale' },
    { ch: '🌵', name: 'Desert Cactus' },
    { ch: '🍕', name: 'Cheesy Pizza' },
    { ch: '🦋', name: 'Azure Butterfly' },
    { ch: '🐢', name: 'Emerald Turtle' },
    { ch: '🍉', name: 'Summer Melon' },
    { ch: '🧁', name: 'Swirl Cupcake' },
    { ch: '🍄', name: 'Forest Shroom' },
    { ch: '👑', name: 'Royal Crown' },
    { ch: '🧸', name: 'Plush Teddy' },
    { ch: '🦁', name: 'Sunny Lion' },
    { ch: '🦉', name: 'Cozy Owl' },
    { ch: '🦩', name: 'Coral Flamingo' },
    { ch: '🦀', name: 'Beach Crab' },
    { ch: '🍒', name: 'Twin Cherries' },
    { ch: '🍑', name: 'Juicy Peach' },
    { ch: '🥑', name: 'Fresh Avocado' },
    { ch: '🍦', name: 'Soft Serve' },
    { ch: '🍭', name: 'Candy Swirl' },
    { ch: '🎈', name: 'Party Balloon' },
    { ch: '🎁', name: 'Gift Box' },
    { ch: '⛵', name: 'Harbor Sailboat' },
    { ch: '🛸', name: 'Cosmic UFO' },
    { ch: '⛄', name: 'Chilly Snowman' },
    { ch: '🎃', name: 'Autumn Pumpkin' },
    { ch: '🤖', name: 'Retro Robot' },
    { ch: '🐉', name: 'Jade Dragon' },
    { ch: '🦜', name: 'Island Parrot' },
    { ch: '🐞', name: 'Lucky Ladybug' },
    { ch: '🐝', name: 'Honey Bee' },
    { ch: '🐬', name: 'Playful Dolphin' },
    { ch: '🍔', name: 'Pixel Burger' },
    { ch: '🌮', name: 'Crunchy Taco' },
    { ch: '🌺', name: 'Hibiscus Bloom' },
    { ch: '🌈', name: 'Sky Rainbow' },
    { ch: '🎸', name: 'Star Guitar' },
    { ch: '🎀', name: 'Satin Ribbon' },
    { ch: '🐥', name: 'Baby Chick' },
    { ch: '🐵', name: 'Playful Monkey' },
    { ch: '🦄', name: 'Magic Unicorn' }
  ];

  // Fallback shading partner if one color dominates > 46% of a rasterized sprite
  const SHADE_PARTNER = {
    R: 'A',
    A: 'R',
    Y: 'O',
    O: 'N',
    N: 'O',
    K: 'P',
    P: 'K',
    B: 'P',
    G: 'Y',
    W: 'M',
    M: 'Y',
    D: 'B'
  };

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

  function pick(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  let paletteRgbCache = null;
  function getPaletteRgb() {
    if (paletteRgbCache) return paletteRgbCache;
    const types = global.JewelGems.GEM_TYPES;
    paletteRgbCache = Object.keys(types).map(function (id) {
      return { id: id, rgb: hexToRgb(types[id].base) };
    });
    return paletteRgbCache;
  }

  /** Weighted perceptual RGB distance (Redmean approximation) */
  function nearestGemColor(r, g, b) {
    const pal = getPaletteRgb();
    let bestId = 'M';
    let bestDist = Infinity;
    for (let i = 0; i < pal.length; i++) {
      const p = pal[i].rgb;
      const rMean = (r + p[0]) * 0.5;
      const dr = r - p[0];
      const dg = g - p[1];
      const db = b - p[2];
      const dist = ((512 + rMean) * dr * dr) / 256 + 4 * dg * dg + ((767 - rMean) * db * db) / 256;
      if (dist < bestDist) {
        bestDist = dist;
        bestId = pal[i].id;
      }
    }
    return bestId;
  }

  /* ==================== GRID HELPERS ==================== */

  function createGrid(rows, cols) {
    const g = [];
    for (let r = 0; r < rows; r++) g.push(new Array(cols).fill('.'));
    return g;
  }

  function setPx(g, r, c, ch) {
    const rr = Math.round(r);
    const cc = Math.round(c);
    if (rr >= 0 && rr < g.length && cc >= 0 && cc < g[0].length) {
      g[rr][cc] = ch;
    }
  }

  function fillEllipse(g, cy, cx, ry, rx, ch) {
    const rows = g.length;
    const cols = g[0].length;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dy = (r - cy) / ry;
        const dx = (c - cx) / rx;
        if (dx * dx + dy * dy <= 1) g[r][c] = ch;
      }
    }
  }

  function fillRect(g, r0, c0, r1, c1, ch) {
    for (let r = Math.max(0, Math.round(r0)); r <= Math.min(g.length - 1, Math.round(r1)); r++) {
      for (let c = Math.max(0, Math.round(c0)); c <= Math.min(g[0].length - 1, Math.round(c1)); c++) {
        g[r][c] = ch;
      }
    }
  }

  /** Wrap every non-empty pixel silhouette with a crisp 1px dark navy outline ('D') */
  function addSilhouetteOutline(g) {
    const rows = g.length;
    const cols = g[0].length;
    const out = createGrid(rows, cols);
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (g[r][c] !== '.') {
          out[r][c] = g[r][c];
        } else {
          for (let d = 0; d < dirs.length; d++) {
            const nr = r + dirs[d][0];
            const nc = c + dirs[d][1];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && g[nr][nc] !== '.') {
              out[r][c] = 'D';
              break;
            }
          }
        }
      }
    }
    return out;
  }

  /** Despeckle isolated 1px color noise so rasterized pixel art forms clean jewel regions */
  function smoothGridColors(g, passes) {
    const rows = g.length;
    const cols = g[0].length;
    let cur = g.map(function (row) { return row.slice(); });

    for (let p = 0; p < (passes || 2); p++) {
      const next = cur.map(function (row) { return row.slice(); });
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ch = cur[r][c];
          if (ch === '.') continue;
          const counts = {};
          let sameCount = 0;
          let bestColor = ch;
          let bestCount = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && cur[nr][nc] !== '.') {
                const nb = cur[nr][nc];
                if (nb === ch) sameCount++;
                counts[nb] = (counts[nb] || 0) + 1;
                if (counts[nb] > bestCount) {
                  bestCount = counts[nb];
                  bestColor = nb;
                }
              }
            }
          }
          // Absorb lonely 1px speckles into dominant neighbor color
          if (sameCount <= 1 && bestCount >= 3) {
            next[r][c] = bestColor;
          }
        }
      }
      cur = next;
    }
    return cur;
  }

  /** Ensure no single color exceeds 46% of active cells so levels always scramble cleanly with 0 pre-locked */
  function rebalanceDominantColor(g) {
    const rows = g.length;
    const cols = g[0].length;
    const counts = {};
    let total = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (g[r][c] !== '.') {
          counts[g[r][c]] = (counts[g[r][c]] || 0) + 1;
          total++;
        }
      }
    }
    if (total === 0) return g;

    const maxAllowed = Math.floor(total * 0.45);
    Object.keys(counts).forEach(function (color) {
      if (counts[color] > maxAllowed) {
        const partner = SHADE_PARTNER[color] || 'M';
        let toShift = counts[color] - maxAllowed;
        // Shift bottom band of that color into its harmonious shading partner
        for (let r = rows - 1; r >= 0 && toShift > 0; r--) {
          for (let c = 0; c < cols && toShift > 0; c++) {
            if (g[r][c] === color) {
              g[r][c] = partner;
              toShift--;
            }
          }
        }
      }
    });
    return g;
  }

  function trimAndNormalizeGrid(g) {
    let minR = g.length, maxR = -1, minC = g[0].length, maxC = -1;
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[0].length; c++) {
        if (g[r][c] !== '.') {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
        }
      }
    }
    if (maxR < minR) return null;
    const out = [];
    for (let r = minR; r <= maxR; r++) {
      out.push(g[r].slice(minC, maxC + 1).join(''));
    }
    return out;
  }

  /* ==================== 1. PROCEDURAL PIXEL-ART ARCHETYPES ==================== */

  function buildProceduralCritter(rng) {
    const g = createGrid(30, 28);
    const palettes = [
      { body: 'O', belly: 'M', accent: 'R', earIn: 'K', name: 'Peach Critter' },
      { body: 'Y', belly: 'W', accent: 'B', earIn: 'K', name: 'Honey Critter' },
      { body: 'K', belly: 'W', accent: 'P', earIn: 'M', name: 'Sakura Critter' },
      { body: 'B', belly: 'W', accent: 'Y', earIn: 'M', name: 'Sky Critter' },
      { body: 'G', belly: 'M', accent: 'O', earIn: 'Y', name: 'Matcha Critter' },
      { body: 'P', belly: 'M', accent: 'K', earIn: 'K', name: 'Berry Critter' },
      { body: 'N', belly: 'M', accent: 'R', earIn: 'K', name: 'Cocoa Critter' }
    ];
    const pal = pick(palettes, rng);
    const earStyle = pick(['bear', 'cat', 'bunny', 'frog'], rng);
    const accessory = pick(['bow', 'scarf', 'hat', 'flower'], rng);

    // Ears
    if (earStyle === 'bear') {
      fillEllipse(g, 6, 7, 3.2, 3.4, pal.body);
      fillEllipse(g, 6, 20, 3.2, 3.4, pal.body);
      fillEllipse(g, 6.4, 7.2, 1.8, 1.8, pal.earIn);
      fillEllipse(g, 6.4, 19.8, 1.8, 1.8, pal.earIn);
    } else if (earStyle === 'cat') {
      for (let i = 0; i < 6; i++) {
        fillRect(g, 3 + i, 5, 3 + i, 6 + i, pal.body);
        fillRect(g, 3 + i, 21 - i, 3 + i, 22, pal.body);
        if (i >= 2 && i <= 4) {
          fillRect(g, 3 + i, 6, 3 + i, 5 + i, pal.earIn);
          fillRect(g, 3 + i, 22 - i, 3 + i, 21, pal.earIn);
        }
      }
    } else if (earStyle === 'bunny') {
      fillEllipse(g, 5, 9, 4.4, 2.2, pal.body);
      fillEllipse(g, 5, 18, 4.4, 2.2, pal.body);
      fillEllipse(g, 5.2, 9, 2.8, 1.1, pal.earIn);
      fillEllipse(g, 5.2, 18, 2.8, 1.1, pal.earIn);
    } else {
      fillEllipse(g, 6, 8.5, 2.6, 2.8, pal.body);
      fillEllipse(g, 6, 18.5, 2.6, 2.8, pal.body);
      fillEllipse(g, 6, 8.5, 1.4, 1.4, 'W');
      fillEllipse(g, 6, 18.5, 1.4, 1.4, 'W');
    }

    // Chibi Head & Body
    fillEllipse(g, 13, 13.5, 6.8, 9.6, pal.body);
    fillEllipse(g, 14.5, 13.5, 4.6, 7.2, pal.belly);
    fillEllipse(g, 22.5, 13.5, 4.8, 6.8, pal.body);
    fillEllipse(g, 23, 13.5, 3.2, 4.3, pal.belly);

    // Little Feet
    fillEllipse(g, 26.8, 9.5, 1.5, 2.2, pal.body);
    fillEllipse(g, 26.8, 17.5, 1.5, 2.2, pal.body);

    // Eyes, cheeks & smile
    fillRect(g, 12, 9, 13, 10, 'D');
    fillRect(g, 12, 17, 13, 18, 'D');
    setPx(g, 12, 9, 'W');
    setPx(g, 12, 17, 'W');
    fillRect(g, 14, 7, 15, 8, 'K');
    fillRect(g, 14, 19, 15, 20, 'K');
    fillRect(g, 15, 13, 15, 14, 'A');
    setPx(g, 16, 12, 'A');
    setPx(g, 16, 15, 'A');

    // Accessories
    if (accessory === 'bow') {
      fillEllipse(g, 6.5, 11.5, 2, 2.4, pal.accent);
      fillEllipse(g, 6.5, 15.5, 2, 2.4, pal.accent);
      fillRect(g, 6, 13, 7, 14, 'Y');
    } else if (accessory === 'scarf') {
      fillRect(g, 18, 7, 20, 20, pal.accent);
      fillRect(g, 19, 10, 19, 17, 'Y');
      fillRect(g, 20, 16, 23, 18, pal.accent);
    } else if (accessory === 'hat') {
      fillRect(g, 6, 8, 7, 19, pal.accent);
      fillRect(g, 2, 10, 6, 17, pal.accent);
      fillRect(g, 5, 10, 5, 17, 'Y');
    } else {
      fillEllipse(g, 6.5, 13.5, 2.2, 2.2, pal.accent);
      setPx(g, 6, 13, 'Y');
      setPx(g, 6, 14, 'Y');
      setPx(g, 7, 13, 'Y');
      setPx(g, 7, 14, 'Y');
    }

    const outlined = rebalanceDominantColor(addSilhouetteOutline(g));
    const earNames = { bear: 'Bear', cat: 'Kitty', bunny: 'Bunny', frog: 'Froggy' };
    return {
      name: `${pal.name.split(' ')[0]} ${earNames[earStyle]}`,
      grid: trimAndNormalizeGrid(outlined)
    };
  }

  function buildProceduralTreat(rng) {
    const g = createGrid(30, 28);
    const kind = pick(['cupcake', 'icecream', 'cake'], rng);
    const frostColor = pick(['K', 'P', 'B', 'G', 'Y', 'O'], rng);
    const baseColor = pick(['M', 'W', 'N', 'O'], rng);
    const topColor = pick(['R', 'Y', 'K', 'O'], rng);

    if (kind === 'cupcake') {
      // Cherry on top
      fillEllipse(g, 4.5, 13.5, 2.2, 2.4, topColor);
      setPx(g, 3, 12, 'W');
      // Frosting tiers
      fillEllipse(g, 9.5, 13.5, 3.6, 6.2, frostColor);
      fillEllipse(g, 13.5, 13.5, 3.8, 9.2, frostColor);
      // Sprinkles
      setPx(g, 9, 11, 'Y'); setPx(g, 10, 16, 'W'); setPx(g, 12, 9, 'R'); setPx(g, 13, 18, 'Y'); setPx(g, 11, 14, 'B');
      // Wrapper cup
      for (let r = 16; r <= 26; r++) {
        const shrink = Math.floor((r - 16) * 0.3);
        for (let c = 5 + shrink; c <= 22 - shrink; c++) {
          g[r][c] = c % 2 === 0 ? baseColor : (baseColor === 'N' ? 'O' : 'Y');
        }
      }
      // Cute face on cup
      fillRect(g, 19, 10, 20, 11, 'D');
      fillRect(g, 19, 16, 20, 17, 'D');
      fillRect(g, 21, 8, 21, 9, 'K');
      fillRect(g, 21, 18, 21, 19, 'K');
      fillRect(g, 21, 13, 21, 14, 'A');
    } else if (kind === 'icecream') {
      // Double scoop cone
      fillEllipse(g, 7.5, 13.5, 4.8, 6.2, frostColor);
      fillEllipse(g, 13.5, 13.5, 4.8, 7.6, topColor === frostColor ? 'Y' : topColor);
      // Face on lower scoop
      fillRect(g, 12, 10, 13, 11, 'D');
      fillRect(g, 12, 16, 13, 17, 'D');
      fillRect(g, 14, 8, 14, 9, 'K');
      fillRect(g, 14, 18, 14, 19, 'K');
      fillRect(g, 14, 13, 14, 14, 'A');
      // Waffle cone
      for (let r = 17; r <= 27; r++) {
        const halfW = Math.max(1, Math.round((27 - r) * 0.65));
        for (let c = 13 - halfW; c <= 14 + halfW; c++) {
          g[r][c] = (r + c) % 3 === 0 ? 'N' : 'O';
        }
      }
    } else {
      // Layered celebration cake
      fillRect(g, 3, 13, 7, 14, 'Y'); // Candle flame & stick
      fillEllipse(g, 3.2, 13.5, 1.5, 1.2, 'O');
      fillRect(g, 5, 13, 8, 14, 'W');
      fillRect(g, 9, 6, 14, 21, frostColor);
      fillRect(g, 15, 4, 24, 23, baseColor === frostColor ? 'M' : baseColor);
      fillRect(g, 15, 4, 17, 23, frostColor);
      fillRect(g, 20, 4, 21, 23, topColor);
      // Dripping icing + berries
      fillRect(g, 18, 6, 19, 7, frostColor);
      fillRect(g, 18, 13, 19, 14, frostColor);
      fillRect(g, 18, 20, 19, 21, frostColor);
      fillRect(g, 25, 3, 26, 24, 'B');
    }

    const outlined = rebalanceDominantColor(addSilhouetteOutline(g));
    const names = { cupcake: 'Swirl Cupcake', icecream: 'Double Scoop', cake: 'Party Cake' };
    return { name: names[kind], grid: trimAndNormalizeGrid(outlined) };
  }

  function buildProceduralButterfly(rng) {
    const g = createGrid(28, 28);
    const wingA = pick(['K', 'O', 'B', 'P', 'Y', 'G'], rng);
    const wingB = pick(['Y', 'P', 'R', 'B', 'K', 'M'].filter(function (c) { return c !== wingA; }), rng);
    const spot = pick(['W', 'Y', 'K', 'B', 'R'].filter(function (c) { return c !== wingA && c !== wingB; }), rng);

    // Upper symmetric wings
    fillEllipse(g, 9.5, 7, 6.2, 5.6, wingA);
    fillEllipse(g, 9.5, 20, 6.2, 5.6, wingA);
    fillEllipse(g, 9.5, 7.2, 3.6, 3.2, wingB);
    fillEllipse(g, 9.5, 19.8, 3.6, 3.2, wingB);
    fillEllipse(g, 8.8, 7.2, 1.6, 1.6, spot);
    fillEllipse(g, 8.8, 19.8, 1.6, 1.6, spot);

    // Lower symmetric wings
    fillEllipse(g, 19.2, 8.5, 5.2, 4.4, wingB);
    fillEllipse(g, 19.2, 18.5, 5.2, 4.4, wingB);
    fillEllipse(g, 19.5, 8.5, 2.4, 2.1, wingA);
    fillEllipse(g, 19.5, 18.5, 2.4, 2.1, wingA);
    setPx(g, 19, 8, spot);
    setPx(g, 19, 19, spot);

    // Center body & antennae
    fillEllipse(g, 14, 13.5, 8.5, 1.8, 'D');
    fillRect(g, 8, 13, 19, 14, 'P');
    fillEllipse(g, 6.5, 13.5, 1.8, 1.8, 'D');
    setPx(g, 4, 11, 'D'); setPx(g, 3, 10, 'Y');
    setPx(g, 4, 16, 'D'); setPx(g, 3, 17, 'Y');

    const outlined = rebalanceDominantColor(addSilhouetteOutline(g));
    return { name: 'Prism Butterfly', grid: trimAndNormalizeGrid(outlined) };
  }

  function buildProceduralHouse(rng) {
    const g = createGrid(30, 28);
    const roof = pick(['R', 'P', 'B', 'O', 'K'], rng);
    const wall = pick(['M', 'W', 'Y'], rng);
    const door = pick(['N', 'A', 'B'], rng);

    // Chimney
    fillRect(g, 4, 18, 9, 20, door);
    // Pitched triangular roof
    for (let r = 3; r <= 12; r++) {
      const half = Math.round((r - 2) * 1.18);
      fillRect(g, r, 13 - half, r, 14 + half, roof);
      if (r % 3 === 0) {
        fillRect(g, r, Math.max(2, 14 - half), r, Math.min(25, 13 + half), roof === 'R' ? 'O' : 'Y');
      }
    }
    // House walls
    fillRect(g, 13, 5, 24, 22, wall);
    // Windows
    fillRect(g, 15, 7, 18, 10, 'B');
    fillRect(g, 15, 17, 18, 20, 'B');
    setPx(g, 16, 8, 'W'); setPx(g, 16, 18, 'W');
    // Door
    fillRect(g, 17, 12, 24, 15, door);
    setPx(g, 21, 14, 'Y');
    // Grass hill & flowers
    fillEllipse(g, 26.5, 13.5, 3.2, 12.5, 'G');
    setPx(g, 25, 6, 'K'); setPx(g, 26, 9, 'Y'); setPx(g, 25, 20, 'R'); setPx(g, 26, 22, 'K');

    const outlined = rebalanceDominantColor(addSilhouetteOutline(g));
    return { name: 'Cozy Cottage', grid: trimAndNormalizeGrid(outlined) };
  }

  function generateProceduralLevel(levelId, seedOverride) {
    const rng = mulberry32((seedOverride || levelId) * 48271 + 911);
    const builders = [
      buildProceduralCritter,
      buildProceduralTreat,
      buildProceduralButterfly,
      buildProceduralHouse
    ];
    const built = builders[(levelId + Math.floor(rng() * 4)) % builders.length](rng);
    return {
      id: levelId,
      name: built.name,
      dynamic: true,
      source: 'procedural',
      trayCols: 10,
      trayRows: 5,
      grid: built.grid
    };
  }

  /* ==================== 2 & 3. RASTERIZER (EMOJI + CUSTOM IMAGE) ==================== */

  /**
   * Convert any canvas/image source into a crisp, despeckled, outlined pixel-art grid.
   */
  function rasterizeSourceToGrid(sourceCanvas, maxGridSize, addOutline) {
    const sw = sourceCanvas.width;
    const sh = sourceCanvas.height;
    const sctx = sourceCanvas.getContext('2d');
    const srcData = sctx.getImageData(0, 0, sw, sh).data;

    // 1. Find tight bounding box of non-transparent pixels (or full image if opaque photo)
    let minX = sw, maxX = -1, minY = sh, maxY = -1;
    let hasTransparency = false;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const a = srcData[(y * sw + x) * 4 + 3];
        if (a < 230) hasTransparency = true;
        if (a >= 60) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;

    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;

    // 2. Fit inside inner target dimensions (leave room for 1px outline if transparent sprite)
    const innerMax = addOutline && hasTransparency ? maxGridSize - 2 : maxGridSize;
    const scale = Math.min(innerMax / cropW, innerMax / cropH);
    const targetW = Math.max(12, Math.min(innerMax, Math.round(cropW * scale)));
    const targetH = Math.max(12, Math.min(innerMax, Math.round(cropH * scale)));

    const small = document.createElement('canvas');
    small.width = targetW;
    small.height = targetH;
    const smCtx = small.getContext('2d');
    smCtx.imageSmoothingEnabled = true;
    smCtx.imageSmoothingQuality = 'high';
    smCtx.clearRect(0, 0, targetW, targetH);
    smCtx.drawImage(sourceCanvas, minX, minY, cropW, cropH, 0, 0, targetW, targetH);

    const img = smCtx.getImageData(0, 0, targetW, targetH).data;
    const pad = addOutline && hasTransparency ? 1 : 0;
    let grid = createGrid(targetH + pad * 2, targetW + pad * 2);

    let opaqueCount = 0;
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const idx = (y * targetW + x) * 4;
        const r = img[idx];
        const g = img[idx + 1];
        const b = img[idx + 2];
        const a = img[idx + 3];
        if (a < 105) continue;
        grid[y + pad][x + pad] = nearestGemColor(r, g, b);
        opaqueCount++;
      }
    }

    if (opaqueCount < 60) return null;

    // 3. Smooth isolated single-pixel speckles so regions feel like real handcrafted pixel art
    grid = smoothGridColors(grid, 2);

    // 4. Wrap transparent sprites with crisp 1px dark navy pixel outline
    if (addOutline && hasTransparency) {
      grid = addSilhouetteOutline(grid);
    }

    // 5. Guarantee no single color exceeds 45% (keeps 0 pre-locked & fun clusters)
    grid = rebalanceDominantColor(grid);

    return trimAndNormalizeGrid(grid);
  }

  /**
   * 2. Emoji-to-Pixel-Art Auto-Generator (falls back cleanly to Procedural if emoji font missing)
   */
  function generateEmojiLevel(levelId, seedOverride) {
    if (typeof document === 'undefined') {
      return generateProceduralLevel(levelId, seedOverride);
    }
    const idx = Math.abs((seedOverride !== undefined ? seedOverride : levelId) * 7 + 3) % EMOJI_BANK.length;
    const entry = EMOJI_BANK[idx];

    const hi = document.createElement('canvas');
    hi.width = 128;
    hi.height = 128;
    const hctx = hi.getContext('2d');
    hctx.clearRect(0, 0, 128, 128);
    hctx.font = '96px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    hctx.fillText(entry.ch, 64, 68);

    const grid = rasterizeSourceToGrid(hi, 28, true);
    if (!grid || grid.length < 10) {
      return generateProceduralLevel(levelId, seedOverride);
    }

    return {
      id: levelId,
      name: `${entry.ch} ${entry.name}`,
      dynamic: true,
      source: 'emoji',
      trayCols: 10,
      trayRows: 5,
      grid: grid
    };
  }

  /**
   * 3. Custom Image-to-Level Importer (accepts loaded HTMLImageElement or HTMLCanvasElement)
   */
  function generateFromImage(imgElement, fileName) {
    const maxDim = 256;
    const scale = Math.min(1, maxDim / Math.max(imgElement.width || 1, imgElement.height || 1));
    const w = Math.max(16, Math.round((imgElement.width || 64) * scale));
    const h = Math.max(16, Math.round((imgElement.height || 64) * scale));

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    octx.drawImage(imgElement, 0, 0, w, h);

    const grid = rasterizeSourceToGrid(off, 28, true);
    if (!grid || grid.length < 8) return null;

    const cleanName = (fileName || 'Custom Art').replace(/\.[^.]+$/, '').slice(0, 22);
    return {
      id: 0,
      name: cleanName || 'Custom Art',
      dynamic: true,
      source: 'custom',
      trayCols: 10,
      trayRows: 5,
      grid: grid
    };
  }

  /**
   * Deterministic infinite dynamic level generator for Level 13, 14, 15, ... ∞
   * Alternates between Emoji Auto-Pixelizer and Procedural Pixel-Art Archetypes!
   */
  function generateDynamicLevel(levelNumber, randomSeed) {
    const useEmoji = (randomSeed !== undefined ? randomSeed : levelNumber) % 2 === 1;
    return useEmoji
      ? generateEmojiLevel(levelNumber, randomSeed)
      : generateProceduralLevel(levelNumber, randomSeed);
  }

  global.JewelGenerator = {
    generateDynamicLevel: generateDynamicLevel,
    generateProceduralLevel: generateProceduralLevel,
    generateEmojiLevel: generateEmojiLevel,
    generateFromImage: generateFromImage
  };
})(window);
