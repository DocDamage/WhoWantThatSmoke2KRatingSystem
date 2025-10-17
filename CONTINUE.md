# Beat Battle Sketchbook — Continuation Guide

Welcome! This document captures exactly where the last Codex session left off so you can resume the overhaul without losing any context. It outlines what’s already working, what still needs attention, and the key decisions made so far.

---

## 1. Current State Snapshot

### 1.1 Core Modules
- Three.js scene lives in `src/BookScene.js`.
  - Already loads paper/graffiti/spine textures from `public/textures/`.
  - Uses bespoke shader (`src/PageShader.js`) for curl/glow.
  - Handles page flips via GSAP, includes audio-reactive lighting and SFX playback.
  - Exposes `turnPage`, `refreshCurrentSpread`, `setTools`, `getCurrentIndex`, `dispose`.

- React shell in `src/App.jsx`.
  - Maintains full tool definitions/state (sequencer, mixer, lyric, book).
  - Renders hidden DOM surfaces (`ToolCache`) for html2canvas to capture.
  - Provides a floating HUD + legend + keyboard shortcuts.
  - Presents a modal editor per tool (`ToolModal` → `ToolSurface`).
  - Hooks `BookScene` API (set tools, refresh textures, track current spread).

- Styling in `src/index.css`.
  - Defines background, HUD, modal, plus each tool’s layout.
  - Includes utility classes for interactive controls (sliders, inputs, actions).

### 1.2 Assets
- Procedurally generated/placeholder textures: `public/textures/paper-grain.png`, `graffiti-overlay.png`, `spine-metal.png`.
- Generated MP3 loop in `public/beats/sample.mp3`.
- SFX for page flips and spray paint in `public/sfx/pageflip.mp3` and `public/sfx/spray.mp3`.

### 1.3 Build Status
- `npm run build` passes (CRA 5). No lint/test harness added yet.

---

## 2. Outstanding Work / Next Steps

### 2.1 Tool Integration
1. **Sequencer Modal → Real Data**
   - Currently uses static patterns and automation values seeded in `INITIAL_TOOLS`.
   - TODO: connect to actual sequencer state or backend when available.
   - Plan to expose callbacks (e.g., `onPatternChange`, `onBpmChange`) to sync with real engine.

2. **Mixer Modal**
   - Similar story: hooking up channel levels/Pan/FX to real audio engine.
   - Need to decide how FX toggles map to actual processing (e.g., send to Tone.js or other system).

3. **Lyric & Book Generators**
   - Templates exist; add logic to fetch/generate content (AI service, stored prompts, etc.).
   - Determine persistence (in-memory vs. API).

### 2.2 BookScene Enhancements
1. **Audio-reactive tuning**
   - Currently using simple average of analyser bins.
   - TODO: experiment with frequency buckets (bass→glow, mids→curl, etc.).

2. **Camera/Post-processing**
   - Optional: add subtle DOF/bloom via `THREE.EffectComposer` (off by default for perf).

3. **Touch input**
   - Only keyboard currently. Add swipe listeners for mobile page turns.

4. **Runtime errors / fallback**
   - Added fallback textures if texture load fails.
   - TODO: log any SFX playback blocks (autoplay policies) and surface non-intrusive UI hint.

### 2.3 UI Polish
1. **Modal resizing**
   - Works on desktop; verify on smaller screens.
   - Possible future: responsive layout for < 1024px (stack cards vertically).

2. **HUD vs Modal overlap**
   - Modal uses `fixed` overlay; ensure z-index doesn’t conflict with other overlays (future features).

3. **Accessibility**
   - Add ARIA labels to buttons, ensure focus trap inside `ToolModal`.
   - Currently, closing modal resets focus to `document`; consider returning focus to triggering button.

### 2.4 Data Persistence
1. **State sync**
   - Currently in-memory via React state.
   - TODO: decide on persistence (localStorage, indexedDB, remote store).

2. **Share/save spreads**
   - Provide a method to export current tool states (JSON or snapshot).

### 2.5 Testing
1. **Unit coverage**
   - No tests yet. Plan: add `jest` + `testing-library` to cover:
     - Tool state transformations (sequencer toggles, mixer sliders).
     - BookScene utility functions (texture load fallback, SFX helper).

2. **Visual regression**
   - Consider Storybook or screenshot diffs once UI stabilizes.

---

## 3. Quick Start for New Codex

```bash
cd C:\wwts\wwtsratings
npm install
npm start   # CRA dev server
```

- Texture/SFX assets pre-generated; no extra steps required.
- React entry: `src/index.js` (strict mode + App).
- CRA environment: uses `react-scripts` so build/test commands standard.

---

## 4. Helpful References (Line Numbers)

| Area | File | Line |
|------|------|------|
| Tool update helper | `src/App.jsx` | 228 |
| Mixer modal logic | `src/App.jsx` | 429 |
| Lyric modal logic | `src/App.jsx` | 594 |
| Book modal logic | `src/App.jsx` | 706 |
| Tool modal component | `src/App.jsx` | 879 |
| BookScene texture load | `src/BookScene.js` | 121 |
| Page flip timeline | `src/BookScene.js` | 324 |
| SFX helpers | `src/BookScene.js` | 524 |
| Modal styles | `src/index.css` | 313 |
| Sequencer controls styles | `src/index.css` | 420 |
| Mixer controls styles | `src/index.css` | 560 |

---

## 5. Immediate TODO (First Hour Checklist)

1. Decide on real data sources for each tool (mock or hook to existing APIs).
2. Implement persistence strategy or confirm session-only is acceptable.
3. Add missing UX polish:
   - Focus trapping in modals.
   - Close modal on Escape.
   - Provide toast/notification when `refreshCurrentSpread` completes.
4. If shipping soon, capture short demo video showcasing:
   - Page flip animation (with SFX).
   - Modal editing updating canvas textures.
   - Audio-reactive glow (ensure `<audio>` permitted to autoplay or add dedicated play button).

---

## 6. Notes from Previous Session

- All destructive commands avoided; repo is not a git repository by default.
- Textures and SFX generated procedurally during session; you can replace with art-directed versions anytime (just keep filenames).
- Build verified after each major change—size increase acceptable.
- If you need faster iteration on 3D, consider enabling hot module reload for Three.js (currently re-initializes on `initBookScene` call).

---

## 7. Contact Handoff

If anything is unclear, search this document first. Every major decision and pending action is listed here. Good luck pushing the Beat Battle Sketchbook to the finish line!

