/**
 * Jewel Coloring — Core Flow Engine (Large Pixel-Art Canvas + 4x10 Pegboard Tray + Zoom/Pan)
 * Strict 2-step manual tap flow:
 * - Tap a misplaced jewel on the board -> selects its 8-way adjacent same-color cluster.
 * - Tap a destination:
 *     * Empty matching-color space on the board -> places as many selected jewels as fit.
 *     * Empty slot (or frame) on the 4x10 periwinkle pegboard Tray -> parks as many as fit.
 * - Tap a jewel in the Tray -> selects all jewels of that color in the Tray; then tap an empty matching space.
 * - Supports zoom (+/-, wheel, mobile pinch) & drag-to-pan when zoomed in. Tray stays pinned at bottom.
 */
(function (global) {
  'use strict';

  class JewelColoringCore {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.levelNumber = 1; // 1..12 handcrafted, 13..∞ infinite dynamic levels!
      this.dynamicLevelCache = {};
      this.currentLevelDef = null;
      this.randomRollCount = 0;
      this.state = null;
      this.history = [];
      this.hintEnabled = false; // Default OFF

      // Manual 2-step selection state
      this.selection = null;

      // Hover state
      this.hoverCell = null;
      this.hoveredCluster = [];
      this.hoverTrayIndex = -1;

      // Zoom & Pan state (board region only; tray stays fixed)
      this.zoom = 1;
      this.minZoom = 1;
      this.maxZoom = 3.6;
      this.panX = 0;
      this.panY = 0;

      // Pointer & pinch tracking
      this.activePointers = new Map();
      this.gesture = null; // { type: 'pan'|'tap', startX, startY, startPanX, startPanY, moved }
      this.pinchStartDist = 0;
      this.pinchStartZoom = 1;

      // Calm straight-line gliding gems & on-demand render scheduling (0 FPS when idle!)
      this.flyingGems = [];
      this.pendingLocks = 0;
      this.lastFrame = 0;
      this.rafId = 0;
      this.needsRender = true;

      this.layout = {
        width: 720,
        height: 620,
        boardViewY: 0,
        boardViewH: 430,
        boardX: 0,
        boardY: 0,
        boardW: 0,
        boardH: 0,
        cellSize: 22,
        trayX: 0,
        trayY: 450,
        trayW: 360,
        trayH: 150,
        trayCols: 10,
        trayRows: 4,
        trayPadX: 12,
        trayPadY: 10,
        slotSize: 28,
        slotGap: 5
      };

      this.cacheDom();
      this.bindEvents();
      this.loadLevelNumber(1);
    }

    cacheDom() {
      this.elLevelLabel = document.getElementById('level-label');
      this.elProgressText = document.getElementById('progress-text');
      this.elProgressFill = document.getElementById('progress-fill');
      this.elStatusMsg = document.getElementById('status-msg');
      this.elOverlay = document.getElementById('result-overlay');
      this.elOverlayTitle = document.getElementById('overlay-title');
      this.elOverlaySub = document.getElementById('overlay-sub');
      this.btnOverlayPrimary = document.getElementById('btn-overlay-primary');
      this.btnOverlaySecondary = document.getElementById('btn-overlay-secondary');

      this.btnPrev = document.getElementById('btn-prev');
      this.btnNext = document.getElementById('btn-next');
      this.btnMenuToggle = document.getElementById('btn-menu-toggle');
      this.elToolsDrawer = document.getElementById('tools-drawer');
      this.btnZoomOut = document.getElementById('btn-zoom-out');
      this.btnZoomReset = document.getElementById('btn-zoom-reset');
      this.btnZoomIn = document.getElementById('btn-zoom-in');
      this.btnHintToggle = document.getElementById('btn-hint-toggle');
      this.btnUndo = document.getElementById('btn-undo');
      this.btnRestart = document.getElementById('btn-restart');
      this.btnMute = document.getElementById('btn-mute');
      this.btnRandomLevel = document.getElementById('btn-random-level');
      this.btnImportImage = document.getElementById('btn-import-image');
      this.inputImportImage = document.getElementById('input-import-image');
    }

    bindEvents() {
      const self = this;

      window.addEventListener('resize', function () { self.resizeCanvas(); });

      this.canvas.addEventListener('pointerdown', function (e) { self.onPointerDown(e); });
      window.addEventListener('pointermove', function (e) { self.onPointerMove(e); });
      window.addEventListener('pointerup', function (e) { self.onPointerUp(e); });
      window.addEventListener('pointercancel', function (e) { self.onPointerUp(e); });
      this.canvas.addEventListener('pointerleave', function () {
        if (self.activePointers.size === 0 && (self.hoverCell || self.hoverTrayIndex !== -1)) {
          self.hoverCell = null;
          self.hoveredCluster = [];
          self.hoverTrayIndex = -1;
          self.requestRender();
        }
      });

      this.canvas.addEventListener('wheel', function (e) {
        if (!self.state || self.state.completed) return;
        const pos = self.getPointerPos(e);
        if (pos.y > self.layout.boardViewH) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.2 : -0.2;
        self.setZoom(self.zoom + delta, pos.x, pos.y);
      }, { passive: false });

      window.addEventListener('keydown', function (e) {
        const k = e.key.toLowerCase();
        if (k === 'escape') {
          self.selection = null;
          self.setStatus('Selection cleared.');
          self.requestRender();
        } else if (k === 'z' || k === 'u') {
          self.undoMove();
        } else if (k === 'r') {
          self.restartCurrentLevel();
        } else if (k === 'h') {
          self.toggleHint();
        } else if (k === '=' || k === '+') {
          self.setZoom(self.zoom + 0.3);
        } else if (k === '-') {
          self.setZoom(self.zoom - 0.3);
        } else if (k === '0') {
          self.setZoom(1);
        }
      });

      this.btnPrev.addEventListener('click', function () {
        if (self.levelNumber > 1) {
          self.loadLevelNumber(self.levelNumber - 1);
        }
      });

      this.btnNext.addEventListener('click', function () {
        self.loadLevelNumber(self.levelNumber + 1);
      });

      this.btnMenuToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        self.toggleToolsDrawer();
      });

      // Collapse tools drawer when tapping outside it
      document.addEventListener('pointerdown', function (e) {
        if (
          self.elToolsDrawer &&
          !self.elToolsDrawer.classList.contains('hidden') &&
          !self.elToolsDrawer.contains(e.target) &&
          e.target !== self.btnMenuToggle
        ) {
          self.setToolsDrawerOpen(false);
        }
      });

      this.btnZoomOut.addEventListener('click', function () { self.setZoom(self.zoom - 0.3); });
      this.btnZoomReset.addEventListener('click', function () { self.setZoom(1); });
      this.btnZoomIn.addEventListener('click', function () { self.setZoom(self.zoom + 0.3); });

      this.btnHintToggle.addEventListener('click', function () { self.toggleHint(); });
      this.btnUndo.addEventListener('click', function () { self.undoMove(); });
      this.btnRestart.addEventListener('click', function () {
        self.setToolsDrawerOpen(false);
        self.restartCurrentLevel();
      });
      this.btnMute.addEventListener('click', function () {
        global.JewelAudio.toggleMute();
        self.syncUI();
      });

      this.btnRandomLevel.addEventListener('click', function () {
        self.setToolsDrawerOpen(false);
        self.loadRandomDynamicLevel();
      });

      this.btnImportImage.addEventListener('click', function () {
        if (self.inputImportImage) {
          self.inputImportImage.value = '';
          self.inputImportImage.click();
        }
      });

      this.inputImportImage.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        self.setToolsDrawerOpen(false);
        self.importImageFile(file);
      });

      this.btnOverlayPrimary.addEventListener('click', function () {
        if (self.state && self.state.completed) {
          self.loadLevelNumber(self.levelNumber + 1);
        } else {
          self.undoMove();
        }
      });

      this.btnOverlaySecondary.addEventListener('click', function () {
        self.restartCurrentLevel();
      });
    }

    toggleToolsDrawer() {
      if (!this.elToolsDrawer) return;
      this.setToolsDrawerOpen(this.elToolsDrawer.classList.contains('hidden'));
    }

    setToolsDrawerOpen(open) {
      if (!this.elToolsDrawer) return;
      this.elToolsDrawer.classList.toggle('hidden', !open);
      this.btnMenuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      this.btnMenuToggle.classList.toggle('active-toggle', open);
    }

    toggleHint() {
      this.hintEnabled = !this.hintEnabled;
      this.syncUI();
      this.setStatus(this.hintEnabled ? 'Hint ON: hovering shows cluster count and matching empty spaces.' : 'Hint OFF.');
      this.requestRender();
    }

    setZoom(nextZoom, pivotX, pivotY) {
      const clamped = Math.max(this.minZoom, Math.min(this.maxZoom, Math.round(nextZoom * 20) / 20));
      const oldZoom = this.zoom;
      if (clamped === oldZoom) return;

      const L = this.layout;
      const cx = pivotX !== undefined ? pivotX : L.width / 2;
      const cy = pivotY !== undefined ? pivotY : L.boardViewH / 2;

      const ratio = clamped / oldZoom;
      this.panX = cx - (cx - this.panX) * ratio;
      this.panY = cy - (cy - this.panY) * ratio;
      this.zoom = clamped;
      this.clampPan();
      this.syncUI();
      this.requestRender();
    }

    clampPan() {
      const L = this.layout;
      if (this.zoom <= 1.001) {
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        return;
      }
      const scaledW = L.boardW * this.zoom;
      const scaledH = L.boardH * this.zoom;
      const margin = 48;

      const minPanX = Math.min(L.width - scaledW - margin, (L.width - scaledW) / 2);
      const maxPanX = Math.max(margin, (L.width - scaledW) / 2);
      const minPanY = Math.min(L.boardViewH - scaledH - margin, (L.boardViewH - scaledH) / 2);
      const maxPanY = Math.max(margin, (L.boardViewH - scaledH) / 2);

      // Anchor relative to base (boardX, boardY)
      const baseLeft = L.boardX * this.zoom;
      const baseTop = L.boardY * this.zoom;
      const curLeft = baseLeft + this.panX;
      const curTop = baseTop + this.panY;

      const clampedLeft = Math.max(minPanX, Math.min(maxPanX, curLeft));
      const clampedTop = Math.max(minPanY, Math.min(maxPanY, curTop));

      this.panX = clampedLeft - baseLeft;
      this.panY = clampedTop - baseTop;
    }

    getLevelDefForNumber(num) {
      const handcrafted = global.JewelLevels.LEVELS;
      if (num >= 1 && num <= handcrafted.length) {
        return handcrafted[num - 1];
      }
      if (!this.dynamicLevelCache[num]) {
        this.dynamicLevelCache[num] = global.JewelGenerator.generateDynamicLevel(num);
      }
      return this.dynamicLevelCache[num];
    }

    loadLevelNumber(num) {
      this.levelNumber = Math.max(1, num);
      const def = this.getLevelDefForNumber(this.levelNumber);
      this.loadLevelDef(def);
    }

    loadRandomDynamicLevel() {
      this.randomRollCount++;
      const seed = Math.floor(Date.now() % 100000) + this.randomRollCount * 37;
      const def = global.JewelGenerator.generateDynamicLevel(this.levelNumber, seed);
      def.isRandom = true;
      this.loadLevelDef(def);
      this.setStatus(`Generated: ${def.name} (${this.state.activeCells.length} jewels)`);
    }

    importImageFile(file) {
      const self = this;
      const reader = new FileReader();
      reader.onload = function (ev) {
        const img = new Image();
        img.onload = function () {
          const def = global.JewelGenerator.generateFromImage(img, file.name);
          if (!def) {
            self.setStatus('Could not convert that image — try a clearer picture.');
            return;
          }
          self.loadLevelDef(def);
          self.setStatus(`Imported "${def.name}" (${self.state.activeCells.length} jewels).`);
        };
        img.onerror = function () {
          self.setStatus('Could not read that image file.');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }

    restartCurrentLevel() {
      if (this.currentLevelDef) {
        this.loadLevelDef(this.currentLevelDef);
      } else {
        this.loadLevelNumber(this.levelNumber);
      }
    }

    loadLevelDef(def) {
      this.currentLevelDef = def;
      this.state = global.JewelLevels.buildLevelState(def);
      this.history = [];
      this.selection = null;
      this.flyingGems = [];
      this.hoverCell = null;
      this.hoveredCluster = [];
      this.hoverTrayIndex = -1;
      this.pendingLocks = 0;
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;

      this.elOverlay.classList.add('hidden');
      this.resizeCanvas();
      this.syncUI();
      this.setStatus('Tap a cluster to select, then tap a matching space or Tray.');
      this.requestRender();
    }

    resizeCanvas() {
      if (!this.state) return;
      const wrap = this.canvas.parentElement;
      const maxW = Math.min(wrap.clientWidth || 720, 920);
      const availH = Math.max(320, Math.min(wrap.clientHeight || (window.innerHeight - 160), 760));

      const trayCols = this.state.trayCols || 10;
      const trayRows = this.state.trayRows || 5;
      const slotGap = maxW < 440 ? 4 : 5;
      const trayPadX = maxW < 440 ? 8 : 11;
      const trayPadY = maxW < 440 ? 7 : 9;

      // Spacious 5x10 (50-slot) pegboard tray sized cleanly for mobile & desktop
      const maxTrayBoxW = Math.min(maxW - 12, 410);
      const slotSizeByW = Math.floor((maxTrayBoxW - trayPadX * 2 - slotGap * (trayCols - 1)) / trayCols);
      const maxTrayBoxH = Math.floor(availH * 0.28);
      const slotSizeByH = Math.floor((maxTrayBoxH - trayPadY * 2 - slotGap * (trayRows - 1)) / trayRows);
      const slotSize = Math.max(19, Math.min(30, slotSizeByW, slotSizeByH));

      const trayW = trayPadX * 2 + trayCols * slotSize + (trayCols - 1) * slotGap;
      const trayH = trayPadY * 2 + trayRows * slotSize + (trayRows - 1) * slotGap;

      const trayGap = 20;
      const topPad = 4;
      const bottomPad = 6;
      const sidePad = 8;

      const boardViewH = availH - trayH - trayGap - bottomPad;
      const maxBoardW = maxW - sidePad * 2;
      const maxBoardH = boardViewH - topPad - 4;

      const cellSize = Math.max(
        10,
        Math.min(28, Math.floor(maxBoardW / this.state.cols), Math.floor(maxBoardH / this.state.rows))
      );

      const boardW = cellSize * this.state.cols;
      const boardH = cellSize * this.state.rows;

      const canvasW = maxW;
      const canvasH = availH;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(canvasW * dpr);
      this.canvas.height = Math.round(canvasH * dpr);
      this.canvas.style.width = canvasW + 'px';
      this.canvas.style.height = canvasH + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.layout = {
        width: canvasW,
        height: canvasH,
        boardViewY: 0,
        boardViewH: boardViewH,
        boardX: Math.round((canvasW - boardW) / 2),
        boardY: Math.round((boardViewH - boardH) / 2),
        boardW: boardW,
        boardH: boardH,
        cellSize: cellSize,
        trayX: Math.round((canvasW - trayW) / 2),
        trayY: boardViewH + trayGap,
        trayW: trayW,
        trayH: trayH,
        trayCols: trayCols,
        trayRows: trayRows,
        trayPadX: trayPadX,
        trayPadY: trayPadY,
        slotSize: slotSize,
        slotGap: slotGap
      };

      this.clampPan();
      this.requestRender();
    }

    /** Convert board (r, c) cell center to canvas screen coordinates (accounting for zoom & pan) */
    getCellCenter(r, c) {
      const worldX = this.layout.boardX + c * this.layout.cellSize + this.layout.cellSize / 2;
      const worldY = this.layout.boardY + r * this.layout.cellSize + this.layout.cellSize / 2;
      return {
        x: worldX * this.zoom + this.panX,
        y: worldY * this.zoom + this.panY
      };
    }

    screenToBoardWorld(sx, sy) {
      return {
        x: (sx - this.panX) / this.zoom,
        y: (sy - this.panY) / this.zoom
      };
    }

    getTraySlotRect(index) {
      const cols = this.layout.trayCols || 10;
      const row = Math.floor(index / cols);
      const col = index % cols;
      const x = this.layout.trayX + this.layout.trayPadX + col * (this.layout.slotSize + this.layout.slotGap);
      const y = this.layout.trayY + this.layout.trayPadY + row * (this.layout.slotSize + this.layout.slotGap);
      return { x: x, y: y, w: this.layout.slotSize, h: this.layout.slotSize };
    }

    getTraySlotCenter(index) {
      const rect = this.getTraySlotRect(index);
      return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
    }

    getPointerPos(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (this.layout.width / rect.width),
        y: (e.clientY - rect.top) * (this.layout.height / rect.height)
      };
    }

    hitTestBoard(sx, sy) {
      if (!this.state || sy > this.layout.boardViewH) return null;
      const w = this.screenToBoardWorld(sx, sy);
      const c = Math.floor((w.x - this.layout.boardX) / this.layout.cellSize);
      const r = Math.floor((w.y - this.layout.boardY) / this.layout.cellSize);
      if (r >= 0 && r < this.state.rows && c >= 0 && c < this.state.cols) {
        return this.state.cells[r][c] || null;
      }
      return null;
    }

    hitTestTraySlot(x, y) {
      if (!this.state) return -1;
      for (let i = 0; i < this.state.trayCapacity; i++) {
        const rect = this.getTraySlotRect(i);
        if (x >= rect.x - 2 && x <= rect.x + rect.w + 2 && y >= rect.y - 2 && y <= rect.y + rect.h + 2) {
          return i;
        }
      }
      return -1;
    }

    isPointInTrayBox(x, y) {
      const L = this.layout;
      return x >= L.trayX && x <= L.trayX + L.trayW && y >= L.trayY && y <= L.trayY + L.trayH;
    }

    getOpenSpacesForColor(colorId) {
      const out = [];
      for (let i = 0; i < this.state.activeCells.length; i++) {
        const c = this.state.activeCells[i];
        if (!c.locked && c.current === null && c.target === colorId) {
          out.push(c);
        }
      }
      return out;
    }

    /* ======================== SNAPSHOT / UNDO ======================== */

    pushSnapshot() {
      const snap = {
        cells: this.state.activeCells.map(function (c) {
          return { r: c.r, c: c.c, current: c.current, locked: c.locked };
        }),
        tray: this.state.tray.map(function (t) { return { color: t.color, id: t.id }; }),
        moves: this.state.moves
      };
      this.history.push(snap);
      if (this.history.length > 80) this.history.shift();
    }

    undoMove() {
      if (!this.state || this.flyingGems.length > 0) return;
      if (this.history.length === 0) return;
      const snap = this.history.pop();
      for (let i = 0; i < snap.cells.length; i++) {
        const sc = snap.cells[i];
        const cell = this.state.cells[sc.r][sc.c];
        cell.current = sc.current;
        cell.locked = sc.locked;
        cell._inFlight = false;
      }
      this.state.tray = snap.tray;
      this.state.moves = snap.moves;
      this.state.completed = false;
      this.state.stuck = false;
      this.selection = null;
      this.elOverlay.classList.add('hidden');
      global.JewelAudio.playTrayPark();
      this.syncUI();
      this.setStatus('Undid last move.');
      this.requestRender();
    }

    /* ======================== POINTER, PINCH, PAN & 2-STEP TAP ======================== */

    onPointerDown(e) {
      if (!this.state || this.state.completed) return;
      const pos = this.getPointerPos(e);
      this.activePointers.set(e.pointerId, pos);

      // 2-finger mobile pinch-to-zoom
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartZoom = this.zoom;
        this.gesture = { type: 'pinch', moved: true };
        return;
      }

      if (this.activePointers.size === 1) {
        const inBoardArea = pos.y <= this.layout.boardViewH;
        this.gesture = {
          type: inBoardArea ? 'board' : 'tray',
          pointerId: e.pointerId,
          startX: pos.x,
          startY: pos.y,
          startPanX: this.panX,
          startPanY: this.panY,
          moved: false
        };
      }
    }

    onPointerMove(e) {
      if (!this.state || this.state.completed) return;
      const pos = this.getPointerPos(e);

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, pos);

        // Handle 2-finger pinch zoom
        if (this.activePointers.size === 2 && this.pinchStartDist > 0) {
          const pts = Array.from(this.activePointers.values());
          const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const midX = (pts[0].x + pts[1].x) / 2;
          const midY = (pts[0].y + pts[1].y) / 2;
          this.setZoom(this.pinchStartZoom * (curDist / this.pinchStartDist), midX, midY);
          return;
        }

        // Handle drag-to-pan when zoomed in on the board region
        if (this.gesture && this.gesture.pointerId === e.pointerId && this.gesture.type === 'board' && this.zoom > 1.01) {
          const dx = pos.x - this.gesture.startX;
          const dy = pos.y - this.gesture.startY;
          if (!this.gesture.moved && Math.hypot(dx, dy) > 10) {
            this.gesture.moved = true;
          }
          if (this.gesture.moved) {
            this.panX = this.gesture.startPanX + dx;
            this.panY = this.gesture.startPanY + dy;
            this.clampPan();
            this.canvas.style.cursor = 'grabbing';
            this.requestRender();
            return;
          }
        }
        return;
      }

      // Passive hover updates (desktop mouse only; skip unnecessary redraws if Hint is OFF)
      if (e.pointerType === 'touch') return;
      const prevHoverCell = this.hoverCell;
      const prevHoverTray = this.hoverTrayIndex;

      const cell = this.hitTestBoard(pos.x, pos.y);
      if (cell && !cell.locked && cell.current && !cell._inFlight) {
        this.hoverCell = cell;
        this.hoveredCluster = this.hintEnabled ? global.JewelLevels.getConnectedCluster(this.state, cell) : [];
        this.hoverTrayIndex = -1;
        this.canvas.style.cursor = 'pointer';
        if (this.hintEnabled && prevHoverCell !== cell) this.requestRender();
        return;
      }

      if (cell && !cell.locked && cell.current === null) {
        this.hoverCell = cell;
        this.hoveredCluster = [];
        this.hoverTrayIndex = -1;
        const canDropHere = this.selection && this.selection.color === cell.target;
        this.canvas.style.cursor = canDropHere ? 'pointer' : 'default';
        if (this.hintEnabled && prevHoverCell !== cell) this.requestRender();
        return;
      }

      this.hoverCell = null;
      this.hoveredCluster = [];

      const slotIdx = this.hitTestTraySlot(pos.x, pos.y);
      this.hoverTrayIndex = slotIdx;

      if (slotIdx !== -1 && slotIdx < this.state.tray.length && !this.state.tray[slotIdx]._inFlight) {
        this.canvas.style.cursor = 'pointer';
      } else if (this.isPointInTrayBox(pos.x, pos.y) && this.selection && this.selection.source === 'board') {
        this.canvas.style.cursor = 'pointer';
      } else {
        this.canvas.style.cursor = this.zoom > 1.01 && pos.y <= this.layout.boardViewH ? 'grab' : 'default';
      }

      if (this.hintEnabled && (prevHoverCell !== null || prevHoverTray !== slotIdx)) {
        this.requestRender();
      }
    }

    onPointerUp(e) {
      if (!this.activePointers.has(e.pointerId)) return;
      const pos = this.getPointerPos(e);
      this.activePointers.delete(e.pointerId);

      if (this.activePointers.size < 2) {
        this.pinchStartDist = 0;
      }

      if (this.gesture && this.gesture.pointerId === e.pointerId) {
        const wasPanOrPinch = this.gesture.moved || this.gesture.type === 'pinch';
        this.gesture = null;
        this.canvas.style.cursor = 'default';
        if (!wasPanOrPinch) {
          this.handleTap(pos);
          this.requestRender();
        }
      }
    }

    handleTap(pos) {
      if (!this.state || this.state.completed || this.flyingGems.length > 0) return;

      // 1. Check board tap
      const cell = this.hitTestBoard(pos.x, pos.y);
      if (cell) {
        if (!cell.locked && cell.current) {
          this.selectBoardCluster(cell);
          return;
        }
        if (!cell.locked && cell.current === null) {
          this.placeSelectionOntoSpace(cell);
          return;
        }
        this.selection = null;
        return;
      }

      // 2. Check Tray tap
      if (this.isPointInTrayBox(pos.x, pos.y)) {
        const slotIdx = this.hitTestTraySlot(pos.x, pos.y);
        const clickedOccupiedGem = slotIdx !== -1 && slotIdx < this.state.tray.length;

        if (clickedOccupiedGem) {
          const clickedColor = this.state.tray[slotIdx].color;
          if (this.selection && this.selection.source === 'tray' && this.selection.color === clickedColor) {
            this.selection = null;
            this.setStatus('Selection cleared.');
          } else {
            this.selection = { source: 'tray', color: clickedColor };
            const count = this.state.tray.filter(function (t) { return t.color === clickedColor; }).length;
            const name = global.JewelGems.GEM_TYPES[clickedColor].name;
            this.setStatus(`Selected ${count} ${name} in Tray — tap an empty ${name} space on the board.`);
          }
          return;
        }

        if (this.selection && this.selection.source === 'board') {
          this.moveSelectedBoardClusterToTray();
          return;
        }

        this.selection = null;
        return;
      }

      // 3. Tapped blank background -> deselect
      if (this.selection) {
        this.selection = null;
        this.setStatus('Selection cleared.');
      }
    }

    selectBoardCluster(cell) {
      if (
        this.selection &&
        this.selection.source === 'board' &&
        this.selection.cells.indexOf(cell) !== -1
      ) {
        this.selection = null;
        this.setStatus('Selection cleared.');
        return;
      }

      const cluster = global.JewelLevels.getConnectedCluster(this.state, cell);
      if (cluster.length === 0) return;

      this.selection = {
        source: 'board',
        cells: cluster,
        anchor: cell,
        color: cell.current
      };

      const name = global.JewelGems.GEM_TYPES[cell.current].name;
      this.setStatus(`Selected ${cluster.length} ${name} — tap ${name} space or Tray.`);
    }

    placeSelectionOntoSpace(tappedSpace) {
      if (!this.selection) {
        this.setStatus('Tap a jewel cluster (or a jewel in the Tray) first to select it.');
        return;
      }

      const selColor = this.selection.color;
      const selName = global.JewelGems.GEM_TYPES[selColor].name;
      const spaceName = global.JewelGems.GEM_TYPES[tappedSpace.target].name;

      if (tappedSpace.target !== selColor) {
        global.JewelAudio.playBump();
        this.setStatus(`That space is ${spaceName} — tap an empty ${selName} space or the Tray.`);
        return;
      }

      // Only fill the connected 8-way empty cluster that was tapped (do not distribute to other disconnected empty spaces)
      const openSpaces = global.JewelLevels.getConnectedEmptyCluster(this.state, tappedSpace);

      if (this.selection.source === 'board') {
        const moveCount = Math.min(this.selection.cells.length, openSpaces.length);
        if (moveCount <= 0) return;

        this.pushSnapshot();
        this.state.moves++;

        const movingCells = this.selection.cells.slice(0, moveCount);
        const origins = movingCells.map((c) => {
          const pt = this.getCellCenter(c.r, c.c);
          c.current = null;
          return pt;
        });

        for (let i = 0; i < moveCount; i++) {
          const dest = openSpaces[i];
          dest.current = selColor;
          dest.locked = true;
          dest._inFlight = true;
          this.launchGemGlide(selColor, origins[i], this.getCellCenter(dest.r, dest.c), true, dest, i + 1);
        }

        const remainingCells = this.selection.cells.slice(moveCount);
        if (remainingCells.length > 0) {
          this.selection = {
            source: 'board',
            cells: remainingCells,
            anchor: remainingCells[0],
            color: selColor
          };
          this.setStatus(`Placed ${moveCount} ${selName} — ${remainingCells.length} still selected.`);
        } else {
          this.selection = null;
          this.setStatus(`Placed ${moveCount} ${selName} into matching spaces.`);
        }
        this.syncUI();
        return;
      }

      if (this.selection.source === 'tray') {
        const matchingIndices = [];
        for (let i = 0; i < this.state.tray.length; i++) {
          if (this.state.tray[i].color === selColor) matchingIndices.push(i);
        }
        const moveCount = Math.min(matchingIndices.length, openSpaces.length);
        if (moveCount <= 0) return;

        this.pushSnapshot();
        this.state.moves++;

        const pickedIndices = matchingIndices.slice(0, moveCount);
        const startPts = pickedIndices.map((idx) => this.getTraySlotCenter(idx));

        for (let i = pickedIndices.length - 1; i >= 0; i--) {
          this.state.tray.splice(pickedIndices[i], 1);
        }

        for (let i = 0; i < moveCount; i++) {
          const dest = openSpaces[i];
          dest.current = selColor;
          dest.locked = true;
          dest._inFlight = true;
          this.launchGemGlide(selColor, startPts[i], this.getCellCenter(dest.r, dest.c), true, dest, i + 1);
        }

        const remainingInTray = matchingIndices.length - moveCount;
        if (remainingInTray > 0) {
          this.selection = { source: 'tray', color: selColor };
          this.setStatus(`Placed ${moveCount} ${selName} — ${remainingInTray} still selected in Tray.`);
        } else {
          this.selection = null;
          this.setStatus(`Placed ${moveCount} ${selName} from Tray onto the board.`);
        }
        this.syncUI();
      }
    }

    moveSelectedBoardClusterToTray() {
      if (!this.selection || this.selection.source !== 'board') return;

      const freeTray = this.state.trayCapacity - this.state.tray.length;
      if (freeTray <= 0) {
        global.JewelAudio.playBump();
        this.setStatus('Tray is full! Place jewels from the Tray onto matching spaces or Undo.');
        return;
      }

      const selColor = this.selection.color;
      const selName = global.JewelGems.GEM_TYPES[selColor].name;
      const moveCount = Math.min(this.selection.cells.length, freeTray);

      this.pushSnapshot();
      this.state.moves++;

      const movingCells = this.selection.cells.slice(0, moveCount);
      const origins = movingCells.map((c) => {
        const pt = this.getCellCenter(c.r, c.c);
        c.current = null;
        return pt;
      });

      const insertAt = this.findTrayInsertIndex(selColor);
      const newItems = [];
      for (let i = 0; i < moveCount; i++) {
        newItems.push({ color: selColor, id: 't_' + Date.now() + '_' + i + '_' + Math.random(), _inFlight: true });
      }
      Array.prototype.splice.apply(this.state.tray, [insertAt, 0].concat(newItems));

      global.JewelAudio.playTrayPark();
      for (let i = 0; i < moveCount; i++) {
        this.launchGemGlide(selColor, origins[i], this.getTraySlotCenter(insertAt + i), false, newItems[i], 0);
      }

      const remainingCells = this.selection.cells.slice(moveCount);
      if (remainingCells.length > 0) {
        this.selection = {
          source: 'board',
          cells: remainingCells,
          anchor: remainingCells[0],
          color: selColor
        };
        this.setStatus(`Moved ${moveCount} ${selName} to Tray — ${remainingCells.length} still selected.`);
      } else {
        this.selection = null;
        this.setStatus(`Moved ${moveCount} ${selName} to Tray.`);
      }
      this.syncUI();
    }

    findTrayInsertIndex(color) {
      let lastSame = -1;
      for (let i = 0; i < this.state.tray.length; i++) {
        if (this.state.tray[i].color === color) lastSame = i;
      }
      return lastSame !== -1 ? lastSame + 1 : this.state.tray.length;
    }

    /* ======================== CALM LINEAR GLIDE ======================== */

    launchGemGlide(color, from, to, isLocking, targetObj, streakPitch) {
      if (isLocking) this.pendingLocks++;
      this.flyingGems.push({
        color: color,
        from: from,
        to: to,
        t: 0,
        duration: 0.13,
        isLocking: isLocking,
        targetObj: targetObj,
        streakPitch: streakPitch || 1
      });
      this.requestRender();
    }

    onGemArrived(flight) {
      if (!flight.isLocking) {
        if (flight.targetObj) flight.targetObj._inFlight = false;
        if (this.flyingGems.length === 0) this.checkBoardEndState();
        return;
      }

      const cell = flight.targetObj;
      if (cell) cell._inFlight = false;
      this.pendingLocks = Math.max(0, this.pendingLocks - 1);

      global.JewelAudio.playGemSnap(flight.streakPitch);
      this.syncUI();
      if (this.flyingGems.length === 0) {
        this.checkBoardEndState();
      }
    }

    checkBoardEndState() {
      if (!this.state || this.pendingLocks > 0) return;

      if (this.state.activeCells.every(function (c) { return c.locked; })) {
        this.state.completed = true;
        global.JewelAudio.playVictory();
        this.elOverlayTitle.textContent = `${this.state.levelDef.name} Complete!`;
        this.elOverlaySub.textContent = `Solved in ${this.state.moves} moves.`;
        this.btnOverlayPrimary.textContent = 'Next Level →';
        this.btnOverlaySecondary.textContent = 'Replay';
        this.elOverlay.classList.remove('hidden');
        return;
      }

      if (this.state.tray.length >= this.state.trayCapacity) {
        const openColors = {};
        for (let i = 0; i < this.state.activeCells.length; i++) {
          const c = this.state.activeCells[i];
          if (!c.locked && c.current === null) openColors[c.target] = true;
        }
        const canMoveTray = this.state.tray.some(function (t) { return !!openColors[t.color]; });
        const canMoveBoard = this.state.activeCells.some(function (c) {
          return !c.locked && c.current && !!openColors[c.current];
        });

        if (!canMoveTray && !canMoveBoard) {
          this.state.stuck = true;
          global.JewelAudio.playBump();
          this.elOverlayTitle.textContent = 'Tray Full!';
          this.elOverlaySub.textContent = 'No matching open spaces left. Undo a move or restart this board.';
          this.btnOverlayPrimary.textContent = '↩ Undo Last Move';
          this.btnOverlaySecondary.textContent = 'Restart Level';
          this.elOverlay.classList.remove('hidden');
        }
      }
    }

    /* ======================== HUD & RENDER LOOP ======================== */

    syncUI() {
      if (!this.state) return;
      const total = this.state.activeCells.length;
      let locked = 0;
      for (let i = 0; i < total; i++) {
        if (this.state.activeCells[i].locked && !this.state.activeCells[i]._inFlight) locked++;
      }
      const pct = total ? Math.round((locked / total) * 100) : 0;
      const def = this.state.levelDef;
      if (def.source === 'custom') {
        this.elLevelLabel.textContent = 'Custom';
      } else if (def.isRandom) {
        this.elLevelLabel.textContent = 'Random';
      } else {
        this.elLevelLabel.textContent = `Level ${this.levelNumber}`;
      }
      this.elLevelLabel.title = def.name;
      this.btnPrev.disabled = this.levelNumber <= 1 && !def.isRandom && def.source !== 'custom';
      this.elProgressText.textContent = `${locked} / ${total} (${pct}%)`;
      this.elProgressFill.style.width = pct + '%';
      this.btnUndo.disabled = this.history.length === 0;
      this.btnMute.textContent = global.JewelAudio.muted ? '🔇' : '🔊';

      this.btnZoomReset.textContent = `${Math.round(this.zoom * 100)}%`;
      this.btnZoomOut.disabled = this.zoom <= this.minZoom + 0.01;
      this.btnZoomIn.disabled = this.zoom >= this.maxZoom - 0.01;

      this.btnHintToggle.textContent = this.hintEnabled ? 'Hint: ON' : 'Hint: OFF';
      this.btnHintToggle.classList.toggle('active-toggle', this.hintEnabled);
    }

    setStatus(text) {
      if (this.elStatusMsg) this.elStatusMsg.textContent = text;
    }

    /**
     * Event-driven on-demand rendering:
     * Runs 0 FPS (0% CPU/GPU) whenever the board is idle, and only ticks rAF
     * while jewels are actively gliding or a single redraw was requested.
     */
    requestRender() {
      this.needsRender = true;
      if (this.rafId) return;
      const self = this;
      this.lastFrame = performance.now();
      this.rafId = requestAnimationFrame(function tick(now) {
        self.rafId = 0;
        const dt = Math.min(0.05, (now - self.lastFrame) / 1000);
        self.lastFrame = now;

        const wasAnimating = self.flyingGems.length > 0;
        if (wasAnimating) {
          self.update(dt);
          self.needsRender = true;
        }

        if (self.needsRender) {
          self.needsRender = false;
          self.render();
        }

        // Keep ticking ONLY while jewels are actively gliding
        if (self.flyingGems.length > 0 || self.needsRender) {
          self.rafId = requestAnimationFrame(tick);
        }
      });
    }

    update(dt) {
      for (let i = this.flyingGems.length - 1; i >= 0; i--) {
        const f = this.flyingGems[i];
        f.t += dt / f.duration;
        if (f.t >= 1) {
          this.flyingGems.splice(i, 1);
          this.onGemArrived(f);
        }
      }
    }

    evalGlide(p0, p1, t) {
      const ease = 1 - Math.pow(1 - t, 2);
      return {
        x: p0.x + (p1.x - p0.x) * ease,
        y: p0.y + (p1.y - p0.y) * ease
      };
    }

    render() {
      if (!this.state) return;
      const ctx = this.ctx;
      const L = this.layout;
      ctx.clearRect(0, 0, L.width, L.height);

      const selectedSet = new Set(
        this.selection && this.selection.source === 'board' ? this.selection.cells : []
      );
      const hoverClusterSet = new Set(this.hoveredCluster);

      let hintHighlightColor = null;
      if (this.hintEnabled) {
        if (this.hoveredCluster.length > 0) {
          hintHighlightColor = this.hoveredCluster[0].current;
        } else if (this.hoverTrayIndex !== -1 && this.hoverTrayIndex < this.state.tray.length) {
          hintHighlightColor = this.state.tray[this.hoverTrayIndex].color;
        } else if (this.selection) {
          hintHighlightColor = this.selection.color;
        }
      }

      const openColors = {};
      for (let i = 0; i < this.state.activeCells.length; i++) {
        const c = this.state.activeCells[i];
        if (!c.locked && c.current === null) openColors[c.target] = true;
      }

      // 1. Clipped Board Viewport (supports smooth zoom & pan without overlapping the Tray)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, L.width, L.boardViewH);
      ctx.clip();

      ctx.translate(this.panX, this.panY);
      ctx.scale(this.zoom, this.zoom);

      for (let i = 0; i < this.state.activeCells.length; i++) {
        const cell = this.state.activeCells[i];
        const x = L.boardX + cell.c * L.cellSize;
        const y = L.boardY + cell.r * L.cellSize;
        const cx = x + L.cellSize / 2;
        const cy = y + L.cellSize / 2;

        const isEmpty = cell.current === null || cell._inFlight;
        const highlightSocket = this.hintEnabled && isEmpty && hintHighlightColor === cell.target;

        global.JewelGems.drawCellBase(ctx, x, y, L.cellSize, cell.target, {
          empty: isEmpty,
          highlight: highlightSocket
        });

        if (cell.locked && !cell._inFlight) {
          global.JewelGems.drawGem(ctx, cx, cy, L.cellSize, cell.target, { locked: true });
          continue;
        }

        if (cell.current && !cell._inFlight) {
          const isSelected = selectedSet.has(cell);
          const isHovered = this.hintEnabled && hoverClusterSet.has(cell);
          global.JewelGems.drawGem(ctx, cx, cy, L.cellSize, cell.current, {
            locked: false,
            selected: isSelected,
            hovered: isHovered
          });
        }
      }

      ctx.restore();

      // Hint-only jewel count badge (in screen space so text stays crisp at any zoom)
      if (this.hintEnabled && this.hoveredCluster.length > 0 && this.hoverCell) {
        const pt = this.getCellCenter(this.hoverCell.r, this.hoverCell.c);
        if (pt.y <= L.boardViewH) {
          const label = `×${this.hoveredCluster.length}`;
          ctx.save();
          ctx.font = '800 12px "Outfit", system-ui, sans-serif';
          const tw = ctx.measureText(label).width + 12;
          const bx = pt.x - tw / 2;
          const by = Math.max(14, pt.y - L.cellSize * this.zoom * 0.65);
          global.JewelGems.roundRectPath(ctx, bx, by - 10, tw, 20, 10);
          ctx.fillStyle = '#fff6e8';
          ctx.fill();
          ctx.strokeStyle = '#d99559';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#7a451c';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, pt.x, by);
          ctx.restore();
        }
      }

      // 2. Fixed 4x10 Periwinkle Pegboard Tray
      this.renderTray(ctx, openColors);

      // 3. Calm straight-line gliding gems
      const glideGemSize = Math.min(L.slotSize * 0.96, L.cellSize * this.zoom);
      for (let i = 0; i < this.flyingGems.length; i++) {
        const f = this.flyingGems[i];
        const pt = this.evalGlide(f.from, f.to, f.t);
        global.JewelGems.drawGem(ctx, pt.x, pt.y, glideGemSize, f.color, { locked: false });
      }
    }

    renderTray(ctx, openColors) {
      const L = this.layout;
      const isFull = this.state.tray.length >= this.state.trayCapacity;
      const canDropToTray = !isFull && this.selection && this.selection.source === 'board';

      ctx.save();

      // Soft drop shadow beneath tray
      global.JewelGems.roundRectPath(ctx, L.trayX, L.trayY + 3, L.trayW, L.trayH, 14);
      ctx.fillStyle = 'rgba(72, 74, 128, 0.22)';
      ctx.fill();

      // Main 4x10 periwinkle-lavender pegboard body
      global.JewelGems.roundRectPath(ctx, L.trayX, L.trayY, L.trayW, L.trayH, 14);
      ctx.fillStyle = isFull ? '#e8b4bd' : '#b7b5de';
      ctx.fill();
      ctx.lineWidth = canDropToTray || isFull ? 2.4 : 2;
      ctx.strokeStyle = isFull
        ? '#d95b70'
        : (canDropToTray ? '#5a67d8' : '#9492c2');
      ctx.stroke();

      // Tray count label
      ctx.font = '700 11px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isFull
        ? '#b8324a'
        : (canDropToTray ? '#4f5bb8' : '#6f72a8');
      ctx.fillText(
        canDropToTray
          ? `TRAY ${this.state.tray.length}/${this.state.trayCapacity} — TAP EMPTY SLOT TO PARK`
          : `TRAY ${this.state.tray.length}/${this.state.trayCapacity}`,
        L.trayX + L.trayW / 2,
        L.trayY - 6
      );

      // Pegboard recessed dimple slots (4 rows x 10 cols = 40 slots)
      for (let i = 0; i < this.state.trayCapacity; i++) {
        const rect = this.getTraySlotRect(i);
        const dimplePad = Math.max(2.5, rect.w * 0.12);
        global.JewelGems.roundRectPath(
          ctx,
          rect.x + dimplePad,
          rect.y + dimplePad,
          rect.w - dimplePad * 2,
          rect.h - dimplePad * 2,
          5
        );
        ctx.fillStyle = isFull ? '#c78c96' : '#8583b0';
        ctx.fill();

        const item = this.state.tray[i];
        const isSelected =
          item &&
          !item._inFlight &&
          this.selection &&
          this.selection.source === 'tray' &&
          this.selection.color === item.color;
        const hintReady = this.hintEnabled && item && !item._inFlight && !!openColors[item.color];

        if (!item && canDropToTray) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        if (item && !item._inFlight) {
          global.JewelGems.drawGem(
            ctx,
            rect.x + rect.w / 2,
            rect.y + rect.h / 2,
            rect.w * 0.96,
            item.color,
            {
              locked: false,
              selected: isSelected,
              ready: hintReady
            }
          );
        }
      }

      ctx.restore();
    }
  }

  window.addEventListener('DOMContentLoaded', function () {
    global.jewelGame = new JewelColoringCore();
  });
})(window);
