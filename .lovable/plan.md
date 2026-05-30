## Goal

Make the collection page feel like the reference: a loose oval cluster of birds floating on parchment, no frames, no squares. Each bird is an isolated illustration that lifts on hover and routes to its detail page on click. Replace the 3 empty-portrait seed birds with 12 pre-generated, bundled bird portraits so the collage is full from the first visit.

## Changes

### 1. Pre-generate 12 demo bird portraits (bundled assets)

- One-off generation in build mode: call `generateBirdPortrait` server fn (or AI Gateway directly) for 12 species, save PNGs to `src/assets/birds/` (e.g. `american-robin.png`, `northern-cardinal.png`, `blue-jay.png`, `barn-owl.png`, `great-horned-owl.png`, `cedar-waxwing.png`, `american-goldfinch.png`, `red-tailed-hawk.png`, `great-blue-heron.png`, `ruby-throated-hummingbird.png`, `house-wren.png`, `black-capped-chickadee.png`).
- Prompt already produces white-background birds; we'll continue relying on `mix-blend-multiply` to drop the white into parchment.
- Import them as ES modules in `src/lib/collection.ts` and use their URLs as `image_data_url` for the seeded demo birds. User-identified birds keep using the runtime-generated data URL.

### 2. Replace `/collection` grid with an oval collage

- Drop the 3-column card grid entirely. New layout: a single relative container roughly 5:3 (or `aspect-[5/3]`) holding birds as absolutely positioned elements.
- Each bird is placed using a deterministic layout function `layoutOval(n)` that returns `{ left%, top%, size%, rotation, z }`. Algorithm:
  - Distribute n birds across concentric ellipses (center cluster denser, outer ring sparser), jittered with a seeded RNG so the same collection always renders the same shape.
  - Vary scale (smallest ~6% width, largest ~18%) and rotation (±6°) for a hand-pinned feel.
  - Heavier/larger birds (owl, heron, hawk) get bigger sizes — derive size weight from a simple per-species table with a sensible default.
- Each bird is a `<Link>` to `/birds/$id` with `bird-portrait` class (existing multiply blend). Hover: `hover:scale-110 hover:-translate-y-1 hover:z-50 transition-transform`, and a small italic serif name label fades in below the bird on hover.
- Page title + intro stay above; collage sits below the gilt divider. Empty state unchanged.

### 3. Identify page — drop the frame

- Remove the `painterly-vignette` wrapper around the revealed portrait. Render the bird directly on parchment with the same `bird-portrait` blend, centered, `object-contain`, generous whitespace.
- Detail page (`birds/$id`) gets the same treatment — no vignette, no frame, just the floating bird on parchment.

### 4. Tidy

- Remove the `DemoBirdGlyph` SVG fallback in collection (no longer needed since all demos have art).
- Keep `painterly-vignette` available in CSS but unused on bird containers; still used on home hero.

## Out of scope

- No layout draggability, no zoom controls, no filter chips.
- No regeneration of the home hero image.
- Login route file stays in place (unused, unlinked) — no cleanup pass.

## Technical notes

- Layout RNG: seed from bird `id` (string hash) so a given bird always lands in the same approximate spot even as the collection grows; positions still recomputed from index when count changes so the cluster stays balanced.
- Sizes use `width: X%` of the container; the container's aspect ratio keeps proportions stable across viewports. On viewports < 640px, drop to `aspect-[4/5]` and reduce max bird size by ~20% so nothing overlaps too aggressively.
- All 12 demo PNGs imported statically — Vite hashes + bundles them.
