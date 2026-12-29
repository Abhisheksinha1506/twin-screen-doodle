# Twin Screen Doodle

![Concept art: A dual-screen handheld on a messy desk, its stylus sweeping a rainbow landscape across the touch screen.](docs/concept-art.svg)

Draw on one screen and see it on another: brushes, 15 colours, fill and undo.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://twin-screen-doodle.vercel.app

![twin-screen-doodle Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["fx.js, render.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["begin, layer, mem, follow"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Dual-screen DS presentation** — the bottom "touch screen" is the
  drawing surface; the top screen shows a live preview plus tool
  status, mirroring the handheld's two displays.
- **Three tools** — pen (smooth Bresenham strokes with round stamps),
  flood fill (scanline-free stack fill), and eraser.
- **15-colour palette and 4 brush sizes** — clicked colours
  auto-switch to the pen, dual-screen.
- **30-step undo and clear** — every stroke, fill, and clear is
  undoable.
- **Save and load** — artwork persists in localStorage; PNG export
  is available in the browser build.
- **Keyboard shortcuts** — 1–4 brush size, Z undo, E eraser, F fill,
  S save — for non-stylus play.

## How to Play / Controls

- **Drag on the lower canvas** — draw with the current tool
- **Click a colour swatch** — select colour (switches to pen)
- **Toolbar** — PEN, FILL, ERASER, UNDO, CLEAR buttons
- **Keys** — `1`–`4` brush size · `Z` undo · `E` eraser toggle ·
  `F` fill toggle · `S` save

## Getting Started

Open `game/index.html` in any modern browser — no build step, no
dependencies. The drawing engine is DOM-free, so
`node game/tests/smoke.js` verifies strokes, fills, undo, and export
headlessly.

## Project Structure

```
game/
  index.html        — dual-canvas shell (top preview + touch screen)
  js/data.js        — screen size, palette, brush tables
  js/sim.js         — pixel-buffer engine: strokes, fill, undo, export
  js/render.js      — dual-screen dual-screen renderer + toolbar
  js/game.js        — pointer input, toolbar/keyboard handling, save
  tests/smoke.js    — 12-check headless test suite
wiki/               — design documentation pages
docs/               — build plan, known issues, playtest notes
```

## Using It Well

The flood fill is the fastest way to block in large areas — tap a
region once and it floods to the nearest drawn boundary. The eraser
paints white rather than transparency because the DS canvas composite
was opaque; strokes remain crisp at 2× upscale thanks to the
pixel-perfect renderer. Undo history holds thirty snapshots, enough
for a full sketch session, and saving happens automatically when a
stroke completes or when `S` is pressed.

## Roadmap / Known Issues

No layers, stencils, or pressure sensitivity. Future work could add a stamp library, symmetry modes, and SD-card-style multi-slot saves.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
