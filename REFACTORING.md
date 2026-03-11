# REFACTORING.md

## Purpose

This document captures one full-template refactor that was done in this repository before the changes were committed.

It is meant to help future agents and manual contributors answer three questions quickly:

1. What did the project look like before the refactor?
2. What kinds of changes were required to turn it into a very different playable?
3. What implementation practices and pitfalls were discovered while doing that work?

This file is intentionally more specific than `README.md` and `AGENTS.md`.
Those files should stay template-oriented. This file is the worked example.

## What The Project Looked Like Before

Before this session, the template was a much simpler showcase scene:

- background: procedural sky and clouds
- hero structure: logo at the top, one character in the center, one large CTA at the bottom
- asset pipeline: only `logo.webp`, `character.webp`, and `button.webp`
- layout model: logo band + centered character + bottom CTA
- generated textures: sky, clouds, CTA glow
- tests: assumed logo/button-centric layout behavior

In other words, it was a generic promotional scene, not a roadside / traffic-style playable.

## User Request Summary

The user asked to refactor the template into a new vertical creative matching supplied reference art and behavior:

- a 1080x1920 road scene
- left-side grass / sidewalk strip
- a chicken character standing near the sidewalk
- multiple road lanes with ambient traffic
- cars spawned from two vehicle assets
- manhole covers on the road
- a top HUD with an online-player counter and score panel
- a bottom footer with `CANCEL NOW`, `GO`, and a hand over the CTA
- whole-screen click behavior preserved through `FbPlayableAd.onCTAClick()`
- custom embedded font support
- future-friendly config for copy and font sizing

The user also iterated on many visual details after the first implementation:

- HUD layering and opacity
- lane rendering
- footer proportions and hand placement
- text scaling on narrow and wide screens
- documentation cleanup to keep the repo template-oriented

## Overall Refactor Plan

The work naturally broke into these tracks:

1. Replace the asset model and embed the new art/font.
2. Replace the old scene layout and runtime with a road-based composition.
3. Introduce ambient animation and HUD logic.
4. Make the new scene responsive in portrait and landscape.
5. Repair TypeScript/editor issues caused by the refactor.
6. Move visible copy and font controls into config.
7. Re-generalize repo docs so the repo remains a reusable template.

## Important Changes Done

### 1. Asset Pipeline Was Expanded

The asset encoder used to embed only three images.
It now embeds:

- `lane_start.webp`
- `character.webp`
- `lane.webp`
- `car1.webp`
- `car2.webp`
- `manhole_cover.webp`
- `hand.webp`
- `font.ttf`

Files changed:

- `scripts/encode-assets.mjs`
- `src/config.ts`
- `src/playableData.ts`
- `scripts/build-readable-data.mjs`
- `src/embeddedAssets.ts` (generated)

Important result:

- `font.ttf` is now treated as a first-class embedded asset and loaded at runtime through `FontFace`.

### 2. The Scene Was Rebuilt Around A Road Layout

The old logo/character/button scene was removed.
The new structure is:

- top HUD
- center playfield
- left decorative strip / sidewalk
- repeated lane-based road surface
- footer CTA area

Files changed:

- `src/main.ts`
- `src/layout.ts`
- `src/config.ts`

Important result:

- the layout system now describes scene zones instead of a logo band and single CTA.

### 3. The Runtime Now Uses Mixed Bitmap + Procedural Rendering

The final scene combines embedded images with procedural textures:

Embedded images are used for:

- character
- repeating edge/grass art
- lane art
- cars
- manhole cover
- hand
- font

Procedural textures are used for:

- HUD background
- score pill
- footer background
- CTA button surfaces
- sidewalk pattern
- background brick pattern
- mask helper texture

Files changed:

- `src/textures.ts`
- `src/main.ts`

Important result:

- the repo no longer depends on button/logo art for UI surfaces
- future refactors can swap visual direction without requiring button sprites

### 4. Copy And Typography Moved Into Config

Visible copy is no longer hardcoded in `src/main.ts`.

Current config sections now include:

- `copy`
- `fontScale`
- `textFit`

Meaning:

- `copy`: user-facing strings
- `fontScale`: base/min/max font sizing intent
- `textFit`: how much of a container text is allowed to occupy before being scaled down

Files changed:

- `src/config.ts`
- `src/main.ts`

Important result:

- text-only edits can often happen in config without touching runtime code
- readable post-build edits in `window.__PLAYABLE_CONFIG__` are more practical

### 5. Text Layout Needed A Second Pass

A key lesson from this refactor:

Config-driven font sizes alone were not enough.
On extreme aspect ratios, text still broke visually.

So the runtime now does:

1. choose a font size from `fontScale`
2. place text according to layout
3. fit text to container bounds where needed

This was necessary for:

- HUD headline and counter
- leaderboard row
- score pill value
- footer button labels

Files changed:

- `src/main.ts`
- `src/config.ts`

Important result:

- future refactors should treat config sizing and fit-to-bounds as complementary, not competing

### 6. Responsiveness Needed Several Follow-Up Fixes

Multiple issues only appeared after visual review:

- cars appearing over the HUD
- half-width HUD background
- distorted repeated backdrop on wide screens
- oversized or broken `GO` button
- text collisions on narrow and wide screens

Solutions that were applied:

- clip gameplay to the playfield
- make HUD background span the full scene width
- tile repeated background art instead of stretching it
- stop mixing sprite `width`/`height` sizing with later `scale.set(1, 1)` resets
- fit text to actual bounds during relayout

Important result:

- a template refactor is not done when the first build passes; visual follow-up fixes are expected

### 7. TypeScript Support Was Tightened

During the refactor, the IDE began reporting warnings like unresolved config/layout properties and Vite alias issues.

Fixes included:

- explicit config interfaces instead of over-narrow inferred `as const` shapes
- Vite/client types in `tsconfig.json`
- path mapping for `@runtime-config`
- looser but clearer Pixi internal module declarations in `src/pixi-internals.d.ts`

Files changed:

- `src/config.ts`
- `tsconfig.json`
- `src/pixi-internals.d.ts`

Important result:

- large refactors are easier to maintain when config/runtime types are explicit instead of inferred from literal objects

### 8. Tests Were Updated To Match The New Scene Model

The original tests assumed:

- logo sizing
- button background sizing
- centered CTA structure

They were updated to validate:

- zone-based layout
- lane positions
- road-space calculations
- button placement
- character/hand scaling logic
- config asset hydration

Files changed:

- `tests/config.test.ts`
- `tests/layout.test.ts`

## Practical Lessons For Future Refactors

### Keep Copy In Config

If text is likely to change:

- put it in `src/config.ts`
- avoid hardcoding it directly in `src/main.ts`

This keeps the readable config in the final artifact useful.

### Keep Font Controls In Config

The current text system expects two layers:

- `fontScale` for intended font size
- `textFit` for container occupancy limits

If text “doesn’t respond” to font size changes, the fit bounds are usually the limiting factor.

### Do Not Mix Width/Height Sizing With Later Scale Resets

This caused a real bug during the session.

With Pixi sprites:

- setting `sprite.width` / `sprite.height` already changes effective scale
- later calling `sprite.scale.set(1, 1)` can visually “break” the element by restoring native texture size

This mattered for the `GO` button.

### Tile Repeating Textures

If an art asset is meant to repeat:

- tile it by logical blocks
- do not stretch one giant sprite if repetition is part of the visual design

This mattered for:

- lane rendering
- background brick pattern

### Expect Visual Iteration After The First Build

The build and tests passed several times before the scene was visually acceptable.
Future large reskins should expect the same.

Typical follow-up areas:

- text density
- HUD overlap
- aspect-ratio edge cases
- button composition
- clipping/masking

## How To Adjust Font Size Now

The current controls live in `src/config.ts`.

### Step 1: Adjust Desired Font Size

Use `fontScale`:

```ts
fontScale: {
  hudLabel: { base, min, max },
  hudCount: { base, min, max },
  hudScore: { base, min, max },
  scorePill: { base, min, max },
  cancelButton: { base, min, max },
  goButton: { base, min, max }
}
```

Meaning:

- `base`: intended size before fit-to-bounds correction
- `min`: floor on small scenes
- `max`: ceiling on large scenes

### Step 2: Adjust Allowed Container Occupancy

Use `textFit`:

```ts
textFit: {
  scorePillWidthFrac,
  scorePillHeightFrac,
  cancelButtonWidthFrac,
  cancelButtonHeightFrac,
  goButtonWidthFrac,
  goButtonHeightFrac
}
```

Meaning:

- larger `WidthFrac` / `HeightFrac` = text may occupy more of the container
- smaller fractions = more padding / more aggressive shrink

### Rule Of Thumb

- If the text changes a little but still looks capped, change `textFit`.
- If the default size is wrong across screens, change `fontScale`.

## Validation Performed During The Refactor

The refactor repeatedly used these checks:

- `npx tsc --noEmit`
- `npm test`
- `npm run build`

The final build contract remained intact:

- single `dist/playable.html`
- readable embedded assets
- readable config
- minified runtime bundle
- Moloco validation still passing

## Files Most Relevant To This Refactor

- `src/main.ts`
- `src/layout.ts`
- `src/config.ts`
- `src/textures.ts`
- `scripts/encode-assets.mjs`
- `scripts/build-readable-data.mjs`
- `tests/config.test.ts`
- `tests/layout.test.ts`
- `tsconfig.json`

## Final Note

This refactor should be treated as an example of how far the template can be changed without breaking the artifact contract.

The important takeaway is not the exact roadside scene.
The important takeaway is the pattern:

- widen the asset/config pipeline first
- redesign layout around scene zones
- move mutable text and font controls into config
- keep UI surfaces procedural where practical
- fit text after layout for extreme aspect ratios
- validate both build contract and visual behavior
