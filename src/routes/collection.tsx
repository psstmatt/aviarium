import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { useCollection } from "@/hooks/use-collection";
import { layoutOval } from "@/lib/collage";
import { pack, type PackBird } from "@/lib/collage-pack";
import { updateBird, type CollectedBird } from "@/lib/collection";

export const Route = createFileRoute("/collection")({
  head: () => ({
    meta: [
      { title: "Your collection · Aviarium" },
      { name: "description", content: "Every bird you've named, painted into a personal cabinet." },
    ],
  }),
  component: Collection,
});

// Tighter, more uniform band so no bird dominates
const SIZE_BAND = { small: 9, medium: 11, large: 13 } as const;
const ASPECT = 5 / 3;
const ASPECT_MOBILE = 4 / 5;

type Pos = { id: string; x: number; y: number; r: number };

function initialPositions(birds: CollectedBird[]): Pos[] {
  const placements = layoutOval(birds);
  return birds.map((b, i) => {
    const r = SIZE_BAND[b.size_hint ?? "medium"] / 2;
    if (b.position) {
      return { id: b.id, x: b.position.xPct, y: b.position.yPct, r };
    }
    const p = placements[i];
    return { id: b.id, x: p?.leftPct ?? 50, y: p?.topPct ?? 50, r };
  });
}

function Collection() {
  const { birds, ready } = useCollection();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  // Aspect tracking for responsive packing
  const [aspect, setAspect] = useState(ASPECT);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setAspect(mq.matches ? ASPECT_MOBILE : ASPECT);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Working positions in state. Re-seed when birds list identity changes.
  const [positions, setPositions] = useState<Pos[]>([]);
  const seedKey = useMemo(() => birds.map((b) => b.id).join("|"), [birds]);
  useEffect(() => {
    if (!ready) return;
    const seeded = initialPositions(birds);
    const packed = pack(seeded as PackBird[], { aspect, padding: 1.2, iterations: 120 });
    setPositions(packed.map((p) => ({ id: p.id, x: p.x, y: p.y, r: p.r })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey, ready, aspect]);

  const [hoverId, setHoverId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const dragMoved = useRef(false);
  const dragOffset = useRef({ dx: 0, dy: 0 });

  const birdById = useMemo(() => {
    const m = new Map<string, CollectedBird>();
    birds.forEach((b) => m.set(b.id, b));
    return m;
  }, [birds]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent, id: string) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pos = positions.find((p) => p.id === id);
      if (!pos) return;
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      dragOffset.current = { dx: xPct - pos.x, dy: yPct - pos.y };
      dragMoved.current = false;
      setDragId(id);
      (e.target as Element).setPointerCapture?.(e.pointerId);
    },
    [positions],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragId || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width) * 100 - dragOffset.current.dx;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100 - dragOffset.current.dy;
      dragMoved.current = true;
      setPositions((prev) => prev.map((p) => (p.id === dragId ? { ...p, x: xPct, y: yPct } : p)));
    },
    [dragId],
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent, id: string) => {
      if (dragId !== id) return;
      const moved = dragMoved.current;
      setDragId(null);
      if (!moved) {
        // treat as click → navigate
        navigate({ to: "/birds/$id", params: { id } });
        return;
      }
      // Relax to avoid overlap, pinning the dropped bird
      setPositions((prev) => {
        const packed = pack(prev as PackBird[], {
          aspect,
          padding: 1.2,
          iterations: 120,
          pinnedIds: new Set([id]),
        });
        // Persist all changed positions
        packed.forEach((p) => {
          updateBird(p.id, { position: { xPct: p.x, yPct: p.y } });
        });
        return packed.map((p) => ({ id: p.id, x: p.x, y: p.y, r: p.r }));
      });
    },
    [dragId, aspect, navigate],
  );

  const posById = useMemo(() => {
    const m = new Map<string, Pos>();
    positions.forEach((p) => m.set(p.id, p));
    return m;
  }, [positions]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-14">
        <div className="text-center">
          <p className="font-serif italic text-[var(--color-burgundy)]">apartment birds</p>
          <h1 className="mt-1 font-serif uppercase tracking-[0.18em] text-4xl md:text-5xl">Heard recently</h1>
        </div>

        {!ready && <p className="mt-12 text-center font-serif italic text-muted-foreground">Opening the cabinet…</p>}

        {ready && birds.length === 0 && (
          <div className="text-center py-20">
            <p className="font-serif italic text-xl text-muted-foreground">Your ledger is empty.</p>
            <Link to="/identify" className="mt-6 inline-block rounded-sm bg-[var(--color-ink)] px-7 py-3 font-serif text-lg text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)]">
              Identify your first bird
            </Link>
          </div>
        )}

        {birds.length > 0 && (
          <div
            ref={containerRef}
            className="relative mx-auto mt-10 w-full aspect-[5/3] max-sm:aspect-[4/5] select-none touch-none"
          >
            {birds.map((b) => {
              const p = posById.get(b.id);
              if (!p) return null;
              const isHover = hoverId === b.id;
              const isDrag = dragId === b.id;
              const someoneActive = hoverId !== null || dragId !== null;
              const dimmed = someoneActive && !isHover && !isDrag;
              return (
                <div
                  key={b.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    width: `${p.r * 2}%`,
                    zIndex: isDrag ? 100 : isHover ? 50 : 1,
                    transition: isDrag ? "none" : "left 300ms ease, top 300ms ease",
                  }}
                >
                  <div
                    role="link"
                    tabIndex={0}
                    aria-label={b.common_name}
                    onPointerDown={(e) => onPointerDown(e, b.id)}
                    onPointerMove={onPointerMove}
                    onPointerUp={(e) => onPointerUp(e, b.id)}
                    onPointerEnter={() => setHoverId(b.id)}
                    onPointerLeave={() => setHoverId((h) => (h === b.id ? null : h))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        navigate({ to: "/birds/$id", params: { id: b.id } });
                      }
                    }}
                    className="group block"
                    style={{
                      cursor: isDrag ? "grabbing" : "grab",
                      transition: "transform 200ms ease, opacity 200ms ease, filter 200ms ease",
                      transform: isDrag ? "scale(1.08)" : isHover ? "scale(1.05)" : "scale(1)",
                      opacity: dimmed ? 0.35 : 1,
                      filter: isDrag
                        ? "drop-shadow(0 14px 18px rgba(60,30,10,0.35))"
                        : isHover
                          ? "drop-shadow(0 8px 10px rgba(60,30,10,0.25))"
                          : "none",
                    }}
                  >
                    {b.image_data_url ? (
                      <img
                        src={b.image_data_url}
                        alt={b.common_name}
                        className="w-full h-auto select-none bird-portrait pointer-events-none"
                        loading="lazy"
                        draggable={false}
                      />
                    ) : (
                      <div className="aspect-square rounded-full bg-muted/40" />
                    )}
                    <div
                      className="pointer-events-none absolute left-1/2 top-full -translate-x-1/2 mt-1 whitespace-nowrap rounded-sm bg-[var(--color-ink)]/90 px-2 py-0.5 font-serif italic text-xs text-[var(--color-parchment)] transition-opacity"
                      style={{ opacity: isHover || isDrag ? 1 : 0 }}
                    >
                      {birdById.get(b.id)?.common_name ?? b.common_name}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {birds.length > 0 && (
          <p className="mt-10 text-center font-serif italic text-sm text-muted-foreground">
            {birds.length} {birds.length === 1 ? "bird" : "birds"} in your ledger · drag to arrange · click to study
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
