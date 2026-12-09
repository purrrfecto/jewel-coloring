/**
 * Jewel Coloring — Diamond-Painting Visual Renderer
 * Matches the bright pastel reference style:
 * - Solid target-colored square pixel-art canvas cells with crisp thin grid lines
 * - One uniform plump beveled-octagon rhinestone/gem shape differentiated only by color
 * - Calm static visuals (zero shimmering, zero bouncing, zero pulsing)
 */
(function (global) {
  'use strict';

  const GEM_TYPES = {
    Y: {
      id: 'Y',
      name: 'Yellow',
      cellBg: '#ffe759',
      cellBorder: '#e5c524',
      base: '#ffd91a',
      light: '#fff899',
      mid: '#f2b800',
      dark: '#c28300'
    },
    M: {
      id: 'M',
      name: 'Cream',
      cellBg: '#fff3d4',
      cellBorder: '#e5d4a8',
      base: '#f6e7b8',
      light: '#fffdf2',
      mid: '#e0cb8d',
      dark: '#b3995b'
    },
    D: {
      id: 'D',
      name: 'Navy',
      cellBg: '#303e52',
      cellBorder: '#202b3b',
      base: '#2b394d',
      light: '#647691',
      mid: '#1f2b3b',
      dark: '#111924'
    },
    N: {
      id: 'N',
      name: 'Brown',
      cellBg: '#c95c16',
      cellBorder: '#9e430b',
      base: '#b84b0a',
      light: '#ef9348',
      mid: '#943805',
      dark: '#612102'
    },
    A: {
      id: 'A',
      name: 'Maroon',
      cellBg: '#a8342b',
      cellBorder: '#82231c',
      base: '#962b22',
      light: '#d96c62',
      mid: '#751c16',
      dark: '#4d0f0b'
    },
    K: {
      id: 'K',
      name: 'Pink',
      cellBg: '#f9a8c4',
      cellBorder: '#e381a4',
      base: '#f68eb4',
      light: '#ffd6e6',
      mid: '#db6592',
      dark: '#a83f69'
    },
    R: {
      id: 'R',
      name: 'Red',
      cellBg: '#ff5c5c',
      cellBorder: '#db3737',
      base: '#ef3232',
      light: '#ff9696',
      mid: '#c91c1c',
      dark: '#8c0d0d'
    },
    B: {
      id: 'B',
      name: 'Blue',
      cellBg: '#66b2ff',
      cellBorder: '#3b8ce6',
      base: '#388eff',
      light: '#a8d3ff',
      mid: '#1f6bd6',
      dark: '#104391'
    },
    G: {
      id: 'G',
      name: 'Green',
      cellBg: '#5cd685',
      cellBorder: '#34b362',
      base: '#2ec466',
      light: '#9ff0bb',
      mid: '#1c9c4c',
      dark: '#0e6630'
    },
    P: {
      id: 'P',
      name: 'Purple',
      cellBg: '#bd8cff',
      cellBorder: '#9761e6',
      base: '#9b59f6',
      light: '#dcbfff',
      mid: '#7836d4',
      dark: '#4d1c94'
    },
    O: {
      id: 'O',
      name: 'Orange',
      cellBg: '#ffa047',
      cellBorder: '#e07a1f',
      base: '#f9811b',
      light: '#ffd09c',
      mid: '#d45f08',
      dark: '#913c02'
    },
    W: {
      id: 'W',
      name: 'White',
      cellBg: '#f4f6fc',
      cellBorder: '#cfd6e8',
      base: '#e8edf7',
      light: '#ffffff',
      mid: '#c5d0e3',
      dark: '#8c9bb5'
    }
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  /**
   * Build the plump beveled-octagon rhinestone points centered at (0,0).
   */
  function getOctagonPoints(r) {
    const a = r * 0.48;
    return [
      [-a, -r], [a, -r],
      [r, -a], [r, a],
      [a, r], [-a, r],
      [-r, a], [-r, -a]
    ];
  }

  function tracePoly(ctx, pts, scale) {
    const s = scale === undefined ? 1 : scale;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0] * s;
      const py = pts[i][1] * s;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  const SPRITE_PX = 96; // High-res cached offscreen sprite resolution
  const gemSpriteCache = {};
  const emptyCellSpriteCache = {};

  function getCachedGemSprite(colorId) {
    if (gemSpriteCache[colorId]) return gemSpriteCache[colorId];
    const gem = GEM_TYPES[colorId];
    if (!gem) return null;

    const c = document.createElement('canvas');
    c.width = SPRITE_PX;
    c.height = SPRITE_PX;
    const sctx = c.getContext('2d');
    const size = SPRITE_PX;
    const r = size * 0.395;
    const pts = getOctagonPoints(r);

    sctx.save();
    sctx.translate(size / 2, size / 2);

    // 1. Smooth top-down vertical gradient base fill
    tracePoly(sctx, pts, 1);
    const bodyGrad = sctx.createLinearGradient(0, -r, 0, r);
    bodyGrad.addColorStop(0, gem.light);
    bodyGrad.addColorStop(0.28, gem.base);
    bodyGrad.addColorStop(0.82, gem.base);
    bodyGrad.addColorStop(1, gem.mid);
    sctx.fillStyle = bodyGrad;
    sctx.fill();

    // 2. Clean top-down 8-facet crown bevels around the wide octagonal table
    const tableScale = 0.64;
    const facetStyles = [
      'rgba(255, 255, 255, 0.34)',
      'rgba(255, 255, 255, 0.19)',
      'rgba(0, 0, 0, 0.03)',
      'rgba(0, 0, 0, 0.11)',
      'rgba(0, 0, 0, 0.16)',
      'rgba(0, 0, 0, 0.11)',
      'rgba(0, 0, 0, 0.03)',
      'rgba(255, 255, 255, 0.22)'
    ];
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const t1 = [p1[0] * tableScale, p1[1] * tableScale];
      const t2 = [p2[0] * tableScale, p2[1] * tableScale];
      sctx.beginPath();
      sctx.moveTo(p1[0], p1[1]);
      sctx.lineTo(p2[0], p2[1]);
      sctx.lineTo(t2[0], t2[1]);
      sctx.lineTo(t1[0], t1[1]);
      sctx.closePath();
      sctx.fillStyle = facetStyles[i];
      sctx.fill();
    }

    // 3. Smooth vertically-lit central octagonal table
    tracePoly(sctx, pts, tableScale);
    const tableGrad = sctx.createLinearGradient(0, -r * tableScale, 0, r * tableScale);
    tableGrad.addColorStop(0, gem.light);
    tableGrad.addColorStop(0.22, gem.base);
    tableGrad.addColorStop(0.9, gem.base);
    tableGrad.addColorStop(1, gem.mid);
    sctx.fillStyle = tableGrad;
    sctx.fill();

    sctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    sctx.fill();

    // 4. Thin crisp outline around each jewel
    tracePoly(sctx, pts, 1);
    sctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    sctx.lineWidth = size * 0.036;
    sctx.lineJoin = 'round';
    sctx.stroke();

    sctx.restore();
    gemSpriteCache[colorId] = c;
    return c;
  }

  function getCachedEmptyHoleSprite(colorId, highlight) {
    const key = colorId + (highlight ? '_hi' : '');
    if (emptyCellSpriteCache[key]) return emptyCellSpriteCache[key];
    const gem = GEM_TYPES[colorId];
    if (!gem) return null;

    const c = document.createElement('canvas');
    c.width = SPRITE_PX;
    c.height = SPRITE_PX;
    const sctx = c.getContext('2d');
    const size = SPRITE_PX;

    sctx.fillStyle = gem.cellBg;
    sctx.fillRect(0, 0, size, size);

    sctx.strokeStyle = 'rgba(0, 0, 0, 0.07)';
    sctx.lineWidth = Math.max(1, size * 0.03);
    sctx.strokeRect(0.5, 0.5, size - 1, size - 1);

    const r = size * 0.39;
    const outerPts = getOctagonPoints(r);
    const innerScale = 0.78;

    sctx.save();
    sctx.translate(size / 2, size / 2);

    tracePoly(sctx, outerPts, 1);
    sctx.fillStyle = gem.mid;
    sctx.fill();

    for (let i = 0; i < outerPts.length; i++) {
      const p1 = outerPts[i];
      const p2 = outerPts[(i + 1) % outerPts.length];
      const t1 = [p1[0] * innerScale, p1[1] * innerScale];
      const t2 = [p2[0] * innerScale, p2[1] * innerScale];
      const mx = (p1[0] + p2[0]) * 0.5;
      const my = (p1[1] + p2[1]) * 0.5;
      const wallDot = (-mx * 0.55 - my * 0.85) / (r || 1);

      sctx.beginPath();
      sctx.moveTo(p1[0], p1[1]);
      sctx.lineTo(p2[0], p2[1]);
      sctx.lineTo(t2[0], t2[1]);
      sctx.lineTo(t1[0], t1[1]);
      sctx.closePath();

      if (wallDot > 0.12) {
        sctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.42, wallDot * 0.42)})`;
      } else if (wallDot < -0.15) {
        sctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.32, -wallDot * 0.34)})`;
      } else {
        sctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
      }
      sctx.fill();
    }

    tracePoly(sctx, outerPts, innerScale);
    sctx.fillStyle = gem.base;
    sctx.fill();
    sctx.fillStyle = highlight ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.12)';
    sctx.fill();

    tracePoly(sctx, outerPts, 1);
    sctx.strokeStyle = highlight ? gem.light : 'rgba(0, 0, 0, 0.18)';
    sctx.lineWidth = highlight ? Math.max(1.6, size * 0.06) : Math.max(0.75, size * 0.03);
    sctx.stroke();

    sctx.restore();
    emptyCellSpriteCache[key] = c;
    return c;
  }

  /**
   * Draw the solid target-colored square pixel-art canvas cell (uses cached sprites when empty).
   */
  function drawCellBase(ctx, x, y, size, colorId, options) {
    const opt = options || {};
    const gem = GEM_TYPES[colorId];
    if (!gem) return;

    if (opt.empty) {
      const sprite = getCachedEmptyHoleSprite(colorId, !!opt.highlight);
      if (sprite) {
        ctx.drawImage(sprite, x, y, size, size);
        return;
      }
    }

    // Fast flat target-color cell fill for occupied cells
    ctx.fillStyle = gem.cellBg;
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.07)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 0.4, y + 0.4, size - 0.8, size - 0.8);
  }

  /**
   * Draw the cached octagonal jewel sprite centered at (cx, cy), plus selection ring if needed.
   */
  function drawGem(ctx, cx, cy, size, colorId, options) {
    const opt = options || {};
    const sprite = getCachedGemSprite(colorId);
    if (!sprite) return;

    ctx.drawImage(sprite, cx - size / 2, cy - size / 2, size, size);

    const selected = !!opt.selected;
    const hovered = !!opt.hovered;
    const ready = !!opt.ready;

    if (selected || hovered || ready) {
      const r = size * 0.395;
      const pts = getOctagonPoints(r);
      ctx.save();
      ctx.translate(cx, cy);
      tracePoly(ctx, pts, 1.07);
      ctx.strokeStyle = selected ? '#ffffff' : (hovered ? '#ffffff' : '#ffe875');
      ctx.lineWidth = selected ? Math.max(2.6, size * 0.08) : Math.max(1.8, size * 0.055);
      ctx.stroke();

      if (selected) {
        tracePoly(ctx, pts, 1.13);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = Math.max(1.6, size * 0.048);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  global.JewelGems = {
    GEM_TYPES: GEM_TYPES,
    drawCellBase: drawCellBase,
    drawGem: drawGem,
    roundRectPath: roundRectPath
  };
})(window);
