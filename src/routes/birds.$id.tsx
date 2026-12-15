import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { getAllBirds, getBirdById, updateBird, removeBird, type CollectedBird } from "@/lib/collection";

export const Route = createFileRoute("/birds/$id")({
  head: ({ params }) => {
    const url = `/birds/${params.id}`;
    const title = `A bird in your ledger · Aviarium`;
    const description = `Field notes, family, and a year of sightings for this entry in your Aviarium ledger.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: BirdDetail,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center font-serif italic">
      That bird isn't in your ledger.
    </div>
  ),
});

// Deterministic pseudo-random sightings over the last 52 weeks, seeded by bird id.
// Birds heard more recently get a heavier recent-week bias.
function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Cell = { date: Date; count: number };
function buildSightings(bird: CollectedBird): { weeks: Cell[][]; total: number; maxCount: number } {
  const demo = bird.id.startsWith("demo-");
  const rng = mulberry32(hashSeed(bird.id));
  const encounters = getAllBirds().filter(b => b.scientific_name === bird.scientific_name && !b.id.startsWith("demo-") && Boolean(b.example) === Boolean(bird.example));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // start: 52 weeks ago, snapped back to a Sunday
  const start = new Date(today);
  start.setDate(start.getDate() - 52 * 7);
  start.setDate(start.getDate() - start.getDay());
  const days: Cell[] = [];
  const lastCapture = new Date(bird.captured_at);
  let total = 0;
  let maxCount = 0;
  for (let i = 0; i < 53 * 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (d > today) { days.push({ date: d, count: -1 }); continue; }
    const daysAgo = Math.max(0, (today.getTime() - d.getTime()) / 86400000);
    // base probability decays from ~0.35 (recent) to ~0.06 (a year ago)
    const recency = Math.max(0, 1 - daysAgo / 365);
    const base = 0.06 + recency * 0.30;
    let count = 0;
    if (rng() < base) count = 1 + Math.floor(rng() * (1 + recency * 3));
    // ensure the actual capture day registers
    if (
      d.getFullYear() === lastCapture.getFullYear() &&
      d.getMonth() === lastCapture.getMonth() &&
      d.getDate() === lastCapture.getDate()
    ) {
      count = Math.max(count, 2);
    }
    if (!demo) count = encounters.filter(b => new Date(b.captured_at).toDateString() === d.toDateString()).length;
    if (count > maxCount) maxCount = count;
    total += count;
    days.push({ date: d, count });
  }
  const weeks: Cell[][] = [];
  for (let w = 0; w < Math.ceil(days.length / 7); w++) {
    weeks.push(days.slice(w * 7, w * 7 + 7));
  }
  return { weeks, total, maxCount: Math.max(maxCount, 1) };
}

function SightingsChart({ bird }: { bird: CollectedBird }) {
  const { weeks, total, maxCount } = useMemo(() => buildSightings(bird), [bird]);
  const levelFor = (c: number) => {
    if (c <= 0) return 0;
    const r = c / maxCount;
    if (r > 0.75) return 4;
    if (r > 0.5) return 3;
    if (r > 0.25) return 2;
    return 1;
  };
  const fills = [
    "color-mix(in oklab, var(--color-ink) 6%, transparent)",
    "color-mix(in oklab, var(--color-burgundy) 22%, transparent)",
    "color-mix(in oklab, var(--color-burgundy) 45%, transparent)",
    "color-mix(in oklab, var(--color-burgundy) 70%, transparent)",
    "var(--color-burgundy)",
  ];
  // month labels: first week index where the month changes
  const monthLabels: Array<{ wi: number; label: string }> = [];
  let lastMonth = -1;
  weeks.forEach((w, wi) => {
    const firstReal = w.find((c) => c.count !== -1) ?? w[0];
    const m = firstReal.date.getMonth();
    if (m !== lastMonth && wi > 0 && wi < weeks.length - 1) {
      monthLabels.push({ wi, label: firstReal.date.toLocaleString(undefined, { month: "short" }) });
      lastMonth = m;
    }
  });
  const dayLabels = ["", "Mon", "", "Wed", "", "Fri", ""];
  const cell = 11;
  const gap = 3;
  const leftPad = 28;
  const topPad = 16;
  const width = leftPad + weeks.length * (cell + gap);
  const height = topPad + 7 * (cell + gap) + 4;

  return (
    <section className="mt-12">
      <div className="flex items-baseline justify-between flex-wrap gap-2">
        <h2 className="font-serif text-xl">{bird.id.startsWith("demo-") ? "Example sightings" : bird.example ? "Sample recordings" : "A year of sightings"}</h2>
        <p className="font-serif italic text-sm text-muted-foreground">
          {total} {total === 1 ? "encounter" : "encounters"} in the last 52 weeks
        </p>
      </div>
      <div className="mt-4 overflow-x-auto rounded-sm border border-[color-mix(in_oklab,var(--color-ink)_12%,transparent)] bg-[color-mix(in_oklab,var(--color-parchment)_60%,transparent)] p-4">
        <svg width={width} height={height} role="img" aria-label="Sightings over the last year">
          {monthLabels.map(({ wi, label }) => (
            <text
              key={`m-${wi}`}
              x={leftPad + wi * (cell + gap)}
              y={topPad - 4}
              fontSize={9}
              fontFamily="serif"
              fontStyle="italic"
              fill="var(--muted-foreground, #6b6b6b)"
            >
              {label}
            </text>
          ))}
          {dayLabels.map((d, i) => d ? (
            <text
              key={`d-${i}`}
              x={0}
              y={topPad + i * (cell + gap) + cell - 1}
              fontSize={9}
              fontFamily="serif"
              fontStyle="italic"
              fill="var(--muted-foreground, #6b6b6b)"
            >
              {d}
            </text>
          ) : null)}
          {weeks.map((w, wi) =>
            w.map((c, di) => {
              if (c.count === -1) return null;
              const level = levelFor(c.count);
              return (
                <rect
                  key={`${wi}-${di}`}
                  x={leftPad + wi * (cell + gap)}
                  y={topPad + di * (cell + gap)}
                  width={cell}
                  height={cell}
                  rx={1.5}
                  fill={fills[level]}
                  stroke="color-mix(in oklab, var(--color-ink) 10%, transparent)"
                  strokeWidth={0.5}
                >
                  <title>
                    {c.date.toLocaleDateString(undefined, { dateStyle: "medium" })} — {c.count} {c.count === 1 ? "sighting" : "sightings"}
                  </title>
                </rect>
              );
            })
          )}
        </svg>
        <div className="mt-3 flex items-center gap-2 font-serif italic text-xs text-muted-foreground">
          <span>quieter</span>
          {fills.map((f, i) => (
            <span key={i} style={{ background: f, width: 10, height: 10, borderRadius: 2, display: "inline-block", border: "0.5px solid color-mix(in oklab, var(--color-ink) 12%, transparent)" }} />
          ))}
          <span>livelier</span>
        </div>
      </div>
    </section>
  );
}

function BirdDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [bird, setBird] = useState<CollectedBird | null>(null);
  const [ready, setReady] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const b = getBirdById(id);
    setBird(b);
    setNotes(b?.notes ?? "");
    setReady(true);
    if (b && typeof document !== "undefined") {
      document.title = `${b.common_name} · Aviarium`;
    }
  }, [id]);


  const saveNotes = () => {
    updateBird(id, { notes });
    setBird((b) => (b ? { ...b, notes } : b));
    toast.success("Notes saved.");
  };

  const remove = () => {
    if (!confirm("Remove this bird from your collection?")) return;
    removeBird(id);
    navigate({ to: "/collection" });
  };

  if (!ready) return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-5xl px-6 py-20 font-serif italic text-muted-foreground">Opening the page…</main>
    </div>
  );
  if (!bird) return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-5xl px-6 py-20 font-serif italic">
        That bird isn't in your ledger. <Link to="/collection" className="ink-link">Back to collection</Link>
      </main>
    </div>
  );

  const eb = (bird.ebird_data ?? {}) as Record<string, any>;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-5xl px-6 py-12">
        <Link to="/collection" className="text-sm font-serif italic text-muted-foreground hover:text-[var(--color-burgundy)]">
          ← back to collection
        </Link>

        <div className="mt-8 grid gap-12 lg:grid-cols-[1.1fr_1fr] items-start">
          <div className="flex items-center justify-center p-6 min-h-[320px]">
            {bird.image_data_url ? (
              <img
                src={bird.image_data_url}
                alt={bird.common_name}
                className="w-full max-w-lg h-auto bird-portrait"
              />
            ) : (
              <p className="font-serif italic text-muted-foreground">A demo bird — no portrait painted.</p>
            )}
          </div>

          <div>
            <p className="font-serif italic text-[var(--color-burgundy)]">
              {bird.example || bird.id.startsWith("demo-") ? "Example · " : "Captured "}{new Date(bird.captured_at).toLocaleDateString(undefined, { dateStyle: "long" })}
            </p>
            <h1 className="mt-2">{bird.common_name}</h1>
            <p className="font-serif italic text-2xl text-muted-foreground">{bird.scientific_name}</p>

            {bird.confidence != null && (
              <p className="mt-3 text-sm font-serif text-muted-foreground">
                {(Number(bird.confidence) * 100).toFixed(0)}% match
              </p>
            )}

            <div className="gilt-divider my-8" />

            <dl className="grid grid-cols-2 gap-4 font-serif">
              {bird.family && (<><dt className="text-muted-foreground">Family</dt><dd>{bird.family}</dd></>)}
              {eb.order && (<><dt className="text-muted-foreground">Order</dt><dd>{eb.order}</dd></>)}
              {eb.familySciName && (<><dt className="text-muted-foreground">Family (sci.)</dt><dd className="italic">{eb.familySciName}</dd></>)}
              {bird.species_code && (<><dt className="text-muted-foreground">eBird code</dt><dd className="font-mono text-xs">{bird.species_code}</dd></>)}
            </dl>

            {bird.audio_data_url && (
              <div className="mt-8">
                <p className="font-serif italic text-sm text-muted-foreground mb-2">{bird.example ? "Sample recording" : "The recording you captured"}</p>
                <audio controls src={bird.audio_data_url} className="w-full" />
              </div>
            )}

            <div className="mt-8">
              <label className="font-serif italic text-sm text-muted-foreground">Field notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-2 font-serif"
                placeholder="Where and when. The light. The weather. The mood…"
              />
              <div className="mt-3 flex gap-3">
                <button
                  onClick={saveNotes}
                  className="rounded-sm bg-[var(--color-ink)] px-5 py-2 font-serif text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)]"
                >
                  Save notes
                </button>
                <button onClick={remove} className="rounded-sm border border-destructive/40 px-5 py-2 font-serif text-destructive hover:bg-destructive/10">
                  Remove from collection
                </button>
              </div>
            </div>

            {bird.alternates && Array.isArray(bird.alternates) && bird.alternates.length > 0 && (
              <div className="mt-10">
                <p className="font-serif text-sm text-muted-foreground uppercase tracking-widest">Other candidates considered</p>
                <ul className="mt-2 font-serif italic text-muted-foreground">
                  {bird.alternates.map((a, i) => (
                    <li key={i}>· {a.common_name} ({a.scientific_name})</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <SightingsChart bird={bird} />
      </main>

      <SiteFooter />
    </div>
  );
}
