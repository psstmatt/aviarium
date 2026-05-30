import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { getBirdById, updateBird, removeBird, type CollectedBird } from "@/lib/collection";

export const Route = createFileRoute("/birds/$id")({
  head: () => ({
    meta: [
      { title: `Bird · Aviarium` },
      { name: "description", content: `A bird from your aviarium ledger.` },
    ],
  }),
  component: BirdDetail,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center font-serif italic">
      That bird isn't in your ledger.
    </div>
  ),
});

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
          <div className="painterly-vignette">
            <div className="aspect-square flex items-center justify-center p-6">
              {bird.image_data_url ? (
                <img
                  src={bird.image_data_url}
                  alt={bird.common_name}
                  className="w-full h-full object-contain bird-portrait"
                />
              ) : (
                <p className="font-serif italic text-muted-foreground">A demo bird — no portrait painted.</p>
              )}
            </div>
          </div>

          <div>
            <p className="font-serif italic text-[var(--color-burgundy)]">
              Captured {new Date(bird.captured_at).toLocaleDateString(undefined, { dateStyle: "long" })}
            </p>
            <h1 className="mt-2">{bird.common_name}</h1>
            <p className="font-serif italic text-2xl text-muted-foreground">{bird.scientific_name}</p>

            {bird.confidence != null && (
              <p className="mt-3 text-sm font-serif text-muted-foreground">
                Identified with {(Number(bird.confidence) * 100).toFixed(0)}% confidence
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
                <p className="font-serif italic text-sm text-muted-foreground mb-2">The recording you captured</p>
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
      </main>
      <SiteFooter />
    </div>
  );
}
