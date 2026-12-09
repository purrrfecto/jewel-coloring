# Jewel Coloring

A lightweight, mobile-friendly pixel-art jewel sorting game inspired by the YouTube Playables game **[Jewel Coloring](https://www.youtube.com/playables/Ugkx83ThhJ_ZVikcXiTPiUBTJ4JQ-hqy97dC)**.

> **Why this exists:** Playing the original YouTube Playables version made my phone run burning hot. This recreation focuses on the same relaxing diamond-painting jewel-sorting loop with **0-FPS idle rendering**, **cached offscreen jewel sprites**, and **reduced motion** so it stays completely cool and battery-friendly on mobile.

## Play Online

- **GitHub Pages:** https://purrrfecto.github.io/jewel-coloring/
- **iPhone / Android Home Screen:** Open the link in Safari (or Chrome) and tap **Share → Add to Home Screen** for a full-screen app icon.
- **Offline on Desktop:** Clone or download the repo and open `index.html` directly in any browser — no build step or server required.

## How to Play

1. **Tap a misplaced jewel on the board** to automatically select all **8-way adjacent** (orthogonal + diagonal) misplaced jewels of the same color.
2. **Tap a destination:**
   - Tap an **empty matching-color jewel hole** on the board to fill that connected empty cluster (any leftover selected jewels stay selected so you can tap the next empty cluster right away).
   - Tap an **empty slot in the 5×10 Tray** to temporarily park your selected jewels and expose the target colors underneath.
3. **Tap a jewel in the Tray** to select all jewels of that color in the Tray, then tap a matching empty cluster on the board to place them.
4. Nothing auto-flies — every placement is under your manual control.

## Features

- **12 Handcrafted Pixel-Art Levels** (`28×29` to `28×32`, 467–646 jewels each) with region-coherent color blocks.
- **Infinite Dynamic Levels (`Level 13+`):** Keep tapping `▶` (or use **🎲 Random** inside `⚙`) for endless auto-generated levels alternating between an Emoji-to-Pixel-Art generator and procedural pixel-art archetypes.
- **Custom Image Import:** Use **📷 Import** inside `⚙` to turn any photo or image on your device into a playable jewel pixel-art canvas (100% client-side; nothing is uploaded).
- **Mobile-Friendly & Cool Running:** Collapsible `⚙` tools drawer, pinch-to-zoom and drag-to-pan, optional **Hint** toggle (default `OFF`), calm static jewel visuals, and event-driven 0-FPS idle rendering.

## Credits

Inspired by the original YouTube Playables game [Jewel Coloring](https://www.youtube.com/playables/Ugkx83ThhJ_ZVikcXiTPiUBTJ4JQ-hqy97dC).
