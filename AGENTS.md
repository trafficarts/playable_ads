# AGENTS.md

This file defines working rules for coding agents in this repository.

## Project summary

- Stack: Vite + TypeScript + PixiJS
- Product: a Moloco-compatible playable ad that must ship as a single HTML file
- Repository role: template for similar playable ads, not just this exact scene
- Entry point: `src/main.ts`
- Output artifact: `dist/playable.html`
- Asset pipeline: `assets/*.webp` -> `scripts/encode-assets.mjs` -> `src/embeddedAssets.ts`
- Font pipeline: `assets/font.ttf` -> `scripts/encode-assets.mjs` -> `src/embeddedAssets.ts` -> `FontFace` in runtime
- Documentation:
  - Russian: `README.md`
  - English: `README.en.md`
  - Refactoring example: `REFACTORING.md`

## Core commands

- Install dependencies: `npm install`
- Dev server: `npm run dev`
- Regenerate embedded assets: `npm run encode:assets`
- Test: `npm test`
- Production build: `npm run build`
- Build validation only: `npm run test:build`

## Important behavior

- `npm run build` runs the full pipeline:
  1. regenerate embedded asset data URIs
  2. run the minified Vite app build
  3. run the readable data build
  4. generate readable inline config/assets JS
  5. inline the readable data block and the minified bundle into HTML
  6. validate the final Moloco artifact
- The final artifact intentionally contains:
  - readable `window.__PLAYABLE_EMBEDDED_ASSETS__`
  - readable `window.__PLAYABLE_CONFIG__`
  - a separate minified app bundle
- `scripts/inline.mjs` expects a single module entry script in `dist/index.html` and injects the readable data block before the minified bundle, then rewrites `dist` to keep only `playable.html`.
- `scripts/validate.mjs` enforces key constraints:
  - output size must stay under 5 MB
  - no external `script` or `link` references
  - no `XMLHttpRequest`
  - no `mraid.js`
  - `FbPlayableAd.onCTAClick()` must be present in the final HTML
  - readable config/assets blocks must remain present
  - the minified app bundle must not re-embed asset data URIs

## Template invariants

- Agents are expected to replace layout, copy, motion, procedural visuals, and embedded artwork.
- Agents are not expected to change the one-file artifact contract unless the user explicitly asks for it.
- Keep the “readable data block + minified runtime bundle” split unless the user explicitly asks for a different artifact format.

## Editing guidelines

- Preserve the single-file build assumption. Avoid changes that introduce extra runtime assets, network requests, or multi-chunk output.
- Treat `src/embeddedAssets.ts` as generated code. Edit `assets/` and rerun `npm run encode:assets` instead of hand-editing the data URIs.
- Keep Moloco click behavior intact in `src/main.ts`; do not change the CTA contract away from `FbPlayableAd.onCTAClick()`.
- Prefer small, targeted changes. The layout and animation logic are compact and tightly coupled.
- When touching `src/layout.ts`, verify both portrait and landscape behavior. Keep elements on-screen and preserve CTA visibility.
- Keep user-facing copy in `src/config.ts` so the readable `window.__PLAYABLE_CONFIG__` block remains patchable after build.
- Keep font size tuning in `src/config.ts` as well. Runtime code may fit text to bounds, but base/min/max sizing values should stay editable in config.
- If a texture is supposed to repeat, tile it by logical scene blocks instead of stretching a single oversized sprite.
- On narrow or wide screens, prefer a second fit-to-bounds pass for text instead of only changing font-size constants.
- When touching build scripts, maintain compatibility with Vite output and the final `dist/playable.html` contract.
- When touching docs, keep both `README.md` and `README.en.md` in sync at a high level.

## Minification instructions

- App code minification lives in `vite.config.ts`.
- Readable config/assets generation lives in `vite.data.config.ts`, `src/playableData.ts`, and `scripts/build-readable-data.mjs`.
- The readable data block is not an accident. Do not “optimize” it away.
- If the user wants a smaller bundle:
  - first remove unused scene logic
  - then reduce Pixi surface in `src/pixi-runtime.ts`
  - then revisit config complexity
- If the user wants to add a Pixi feature:
  - import only the required symbol through `src/pixi-runtime.ts`
  - add only the required Pixi init modules there
  - rerun `npm run build` and inspect whether bundle size changed materially
- If the user wants to remove a Pixi feature:
  - remove the scene code first
  - remove the Pixi symbol from `src/pixi-runtime.ts`
  - rebuild and confirm validation still passes
- Avoid switching back to root `pixi.js` imports unless the user explicitly accepts the size tradeoff.

## Validation checklist

Before finishing changes, run the relevant checks:

1. `npm test`
2. `npm run build`

If dependencies are not installed or commands cannot be executed, report that explicitly.

## Known weak spots

- `src/main.ts` mixes bootstrap, scene construction, layout, and animation in one file, so regressions are easy to introduce.
- `src/layout.ts` only has basic bounds tests; unusual aspect ratios and oversized assets are not well covered.
- The build scripts rely on regex-based HTML rewriting, which is brittle if Vite output structure changes.
- Large embedded assets can silently push the artifact toward Moloco size limits.
- Pixi import changes can accidentally create mismatched class instances between modules, especially around `Texture` and `Sprite.from`.
- Text can still break visually on extreme aspect ratios if layout changes skip the relayout-time fit pass in `src/main.ts`.
