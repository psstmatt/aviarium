import type { CollectedBird } from "@/lib/collection";

// Simple seeded RNG (mulberry32)
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type Placement = {
  leftPct: number;
  topPct: number;
  widthPct: number;
  rotateDeg: number;
  z: number;
};

const SIZE_BASE = { small: 9, medium: 13, large: 17 } as const;

/**
 * Lay birds out in a loose oval cluster, denser in the middle. Deterministic
 * per (count, ids) so the collage is stable across renders.
 */
export function layoutOval(birds: CollectedBird[]): Placement[] {
  const n = birds.length;
  if (n === 0) return [];

  // Sort larger birds toward the middle, smaller toward the edges.
  const sized = birds.map((b, i) => ({
    b, i,
    size: SIZE_BASE[b.size_hint ?? "medium"],
  }));
  // Center indices: alternate from middle outward
  const ordered = [...sized].sort((a, b) => b.size - a.size);
  const placements: Placement[] = new Array(n);

  const seed = hash(birds.map((b) => b.id).join("|") + "::" + n);
  const rand = rng(seed);

  // Generate candidate slots on concentric ellipses, then assign.
  type Slot = { x: number; y: number; ring: number };
  const slots: Slot[] = [];
  // Number of rings depends on count
  const rings = Math.max(2, Math.ceil(Math.sqrt(n / 2)));
  let remaining = n;
  for (let r = 0; r < rings && remaining > 0; r++) {
    const ringFrac = (r + 1) / rings; // 0..1
    // Outer rings hold more
    const slotsThisRing = r === 0
      ? Math.min(remaining, Math.max(1, Math.round(n * 0.18)))
      : Math.min(remaining, Math.round(n * (0.25 + r * 0.15)));
    const ax = 0.42 * ringFrac;  // ellipse half-width (fraction of container)
    const ay = 0.34 * ringFrac;  // ellipse half-height
    const phase = rand() * Math.PI * 2;
    for (let k = 0; k < slotsThisRing; k++) {
      const t = phase + (k / slotsThisRing) * Math.PI * 2;
      // jitter
      const jx = (rand() - 0.5) * 0.06;
      const jy = (rand() - 0.5) * 0.06;
      slots.push({
        x: 0.5 + Math.cos(t) * ax + jx,
        y: 0.5 + Math.sin(t) * ay * 0.95 + jy,
        ring: r,
      });
    }
    remaining -= slotsThisRing;
  }
  // Pad if short
  while (slots.length < n) {
    slots.push({ x: 0.5 + (rand() - 0.5) * 0.6, y: 0.5 + (rand() - 0.5) * 0.5, ring: rings });
  }

  // Sort slots so the most central ones come first → biggest birds go middle.
  slots.sort((a, b) => Math.hypot(a.x - 0.5, a.y - 0.5) - Math.hypot(b.x - 0.5, b.y - 0.5));

  ordered.forEach(({ b, i, size }, idx) => {
    const slot = slots[idx];
    const sizeJitter = (rand() - 0.5) * 2.5;
    placements[i] = {
      leftPct: slot.x * 100,
      topPct: slot.y * 100,
      widthPct: size + sizeJitter,
      rotateDeg: (rand() - 0.5) * 10,
      z: Math.round((1 - slot.ring / rings) * 10) + Math.floor(rand() * 3),
    };
    // mark bird id so callers can find by id
    void b;
  });

  return placements;
}
