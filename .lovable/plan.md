# Polish Pass

## 1. Collage: hover + drag + non-overlapping auto-pack

**Hover (when not dragging)**
- Hovered bird: `scale(1.05)` + soft drop shadow + name tooltip below
- Other birds: fade to `opacity: 0.4`
- Smooth 200ms transitions

**Drag**
- Pointer-events drag (mouse + touch) on each bird, no library needed
- While dragging: bird lifts (`scale 1.08`, stronger shadow, `z-50`, cursor grabbing), others stay dimmed
- Drop = commit new position to `localStorage` (per-bird `xPct`, `yPct`) so layout persists

**Non-overlapping guarantee**
- New `src/lib/collage-pack.ts`: simple force-relax pass
  - Each bird has a circular bounding radius from its size
  - After any interaction (drop, add, resize), iterate ~60 passes: push overlapping pairs apart along their center axis, clamp to container bounds
  - Sizes normalized to a tighter band (e.g. 9%–14% of width) so no bird dominates
- Runs after: initial layout, drop, new bird added
- Animated settle: birds tween to their resolved position over ~300ms

**Storage**
- Extend `CollectedBird` with optional `position: {xPct, yPct}` persisted in `localStorage`
- If absent, seed from `layoutOval` then pack

## 2. Navigation cleanup
- Trim `SiteHeader` to wordmark + Identify + Collection (drop Home link; logo click goes home)
- Active state: subtle underline only, no italic color shift

## 3. Homepage simplification
- Strip current marketing sections down to:
  - Hero: feather mark + "Aviarium" wordmark + one-line tagline
  - Primary CTA: "Identify a bird"
  - Small horizontal strip: 5 most-recent collection birds (background-free, linking to /collection)
- Remove any leftover demo sections, accordions, feature cards

## 4. Logo: refined feather mark
- Generate a single hand-drawn ink feather (transparent PNG, warm ink color matching parchment palette) via `imagegen` premium
- Save as `src/assets/logo-feather.png`
- Replace current logo glyph in `SiteHeader` and homepage hero
- Sized small (h-6) next to wordmark in header, larger (h-16) in hero

## Technical notes
- All in frontend: `src/routes/collection.tsx`, `src/routes/index.tsx`, `src/components/SiteHeader.tsx`, new `src/lib/collage-pack.ts`, updated `src/lib/collection.ts` (position field), new `src/assets/logo-feather.png`
- No backend changes
- Pack algorithm is O(n²) per pass × ~60 passes — fine for ≤30 birds
- Drag uses native pointer events, no dnd-kit dependency

## Out of scope
- Resizing birds manually
- Rotating birds manually
- Saving multiple collage arrangements
- Mobile-specific drag tuning beyond basic touch support
