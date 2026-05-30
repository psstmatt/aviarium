// Non-overlapping packing for the bird collage.
// Birds are modeled as circles; we iteratively push overlapping pairs apart
// and clamp inside the container. Inputs/outputs are in percent units (0-100)
// of the container's width (x) and height (y). We work in a normalized aspect
// space so circular radii are stable regardless of container aspect ratio.

export type PackBird = {
  id: string;
  x: number; // % of width  (0..100)
  y: number; // % of height (0..100)
  r: number; // % of width  (radius)
};

export type PackOptions = {
  /** container aspect (width / height). default 5/3 */
  aspect?: number;
  /** number of relaxation iterations */
  iterations?: number;
  /** additional gap between birds, in % of width */
  padding?: number;
  /** treat birds with these ids as fixed (won't move) */
  pinnedIds?: Set<string>;
};

/**
 * Relax positions so no two circles overlap and all stay inside [0,100] bounds.
 * Mutates a copy and returns it.
 */
export function pack(birds: PackBird[], opts: PackOptions = {}): PackBird[] {
  const aspect = opts.aspect ?? 5 / 3;
  const iters = opts.iterations ?? 80;
  const pad = opts.padding ?? 0.5;
  const pinned = opts.pinnedIds ?? new Set<string>();

  const out = birds.map((b) => ({ ...b }));
  const n = out.length;
  if (n < 2) return clampAll(out, aspect);

  for (let it = 0; it < iters; it++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = out[i];
        const b = out[j];
        // Convert y to width-units so radii are isotropic
        const dx = a.x - b.x;
        const dy = (a.y - b.y) / aspect;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const minDist = a.r + b.r + pad;
        if (dist < minDist) {
          const overlap = (minDist - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;
          const aPinned = pinned.has(a.id);
          const bPinned = pinned.has(b.id);
          if (aPinned && bPinned) continue;
          if (aPinned) {
            b.x -= nx * overlap * 2;
            b.y -= ny * overlap * 2 * aspect;
          } else if (bPinned) {
            a.x += nx * overlap * 2;
            a.y += ny * overlap * 2 * aspect;
          } else {
            a.x += nx * overlap;
            a.y += ny * overlap * aspect;
            b.x -= nx * overlap;
            b.y -= ny * overlap * aspect;
          }
          moved = true;
        }
      }
    }
    clampAll(out, aspect);
    if (!moved) break;
  }
  return out;
}

function clampAll(out: PackBird[], aspect: number): PackBird[] {
  for (const p of out) {
    // radius in y-units = r * aspect (height % per width %)
    const ry = p.r * aspect;
    if (p.x < p.r) p.x = p.r;
    if (p.x > 100 - p.r) p.x = 100 - p.r;
    if (p.y < ry) p.y = ry;
    if (p.y > 100 - ry) p.y = 100 - ry;
  }
  return out;
}
