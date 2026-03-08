# Moloco Playable Template (English)

[Русская версия](./README.md)

This repository is a template for single-file Moloco-style playable ads built with Vite, TypeScript, and PixiJS.

The specific scene can change from project to project. The contract should stay the same:
- build a single `dist/playable.html`
- keep the runtime bundle minified
- keep full config and embedded assets readable inside the final artifact
- keep Moloco click behavior on `FbPlayableAd.onCTAClick()`

## Template contract
- Gameplay, layout, art, copy, and animation can be replaced.
- The build pipeline, output shape, and readable output config should be preserved unless the project intentionally changes the artifact contract.
- `dist/playable.html` must remain self-contained. No external assets, no runtime fetches, no extra files.

## Output structure
The final artifact contains two inline scripts:
1. A readable data block:
   - `window.__PLAYABLE_EMBEDDED_ASSETS__`
   - `window.__PLAYABLE_CONFIG__`
2. A separately minified app bundle

People can patch colors, text, timings, and even embedded asset data directly in `dist/playable.html` without rebuilding.

## Commands
Install dependencies:
```bash
npm install
```

Run the dev server:
```bash
npm run dev
```

Run tests:
```bash
npm test
```

Build the production artifact:
```bash
npm run build
```

Output:
```text
dist/playable.html
```

## Build pipeline
`npm run build` does the full production flow:
1. regenerate `src/embeddedAssets.ts` from `assets/*.webp`
2. build the minified Pixi app bundle with Vite
3. build the readable data module
4. generate a readable inline script for config and assets
5. inline both scripts into `dist/playable.html`
6. validate the final Moloco artifact

Important files:
- `src/main.ts`: scene bootstrap, input handling, animation loop
- `src/config.ts`: source-of-truth config structure and config builder
- `src/playableData.ts`: exports the readable config/assets source used for artifact generation
- `src/pixi-runtime.ts`: minimal Pixi surface used by the project
- `scripts/build-readable-data.mjs`: converts exported config/assets into readable JS for the artifact
- `scripts/inline.mjs`: injects the readable data block and the minified app bundle
- `scripts/validate.mjs`: enforces the artifact contract

## Minification rules
Minification is intentional and split by responsibility:
- app code is minified in `vite.config.ts`
- config and embedded assets stay readable in the output artifact

If you need stronger bundle shrink:
- reduce Pixi features in `src/pixi-runtime.ts`
- remove unused scene code from `src/main.ts`
- remove config branches that are no longer used
- keep the readable data script unminified

Do not:
- minify `window.__PLAYABLE_CONFIG__`
- minify `window.__PLAYABLE_EMBEDDED_ASSETS__`
- re-inline assets into the app bundle
- switch back to root `pixi.js` imports unless you accept a larger bundle

## Changing the playable
Safe areas for template adaptation:
- layout logic in `src/layout.ts`
- copy and motion values in `src/config.ts`
- procedural drawing in `src/textures.ts`
- scene assembly in `src/main.ts`
- source art in `assets/`

When adding Pixi features:
- import only what you need through `src/pixi-runtime.ts`
- add any required Pixi init modules there
- verify `npm run build` still produces a smaller or reasonable bundle
- confirm the final HTML still contains readable config/assets and no external references

When removing Pixi features:
- remove the unused symbol from `src/pixi-runtime.ts`
- remove matching code in `src/main.ts` or helpers
- rerun `npm run build` and compare size

## Assets
Replace source art in:
- `assets/logo.webp`
- `assets/character.webp`
- `assets/button.webp`

Then regenerate embedded assets:
```bash
npm run encode:assets
```

`src/embeddedAssets.ts` is generated code. Do not hand-edit it.

## Validation checklist
Before finishing changes:
1. run `npm test`
2. run `npm run build`
3. confirm `dist/playable.html` works as a single file
4. confirm readable config/assets are still present in the artifact

## Notes for agents
- Treat this repository as a template, not a one-off scene.
- Prefer changing scene logic and config over changing the artifact contract.
- If you touch build scripts, preserve the readable data block plus minified bundle split.
- If you change Pixi imports, check dev mode and production build, because mismatched Pixi classes can break texture handling.
