import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/use-auth";
import { getBird, updateBirdNotes, deleteBird } from "@/lib/birds.functions";
import { publicImageUrl, signedAudioUrl } from "@/lib/storage";

export const Route = createFileRoute("/birds/$id")({
  head: ({ params }) => ({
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
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fetchBird = useServerFn(getBird);
  const updateNotesFn = useServerFn(updateBirdNotes);
  const deleteFn = useServerFn(deleteBird);

  useEffect(() => { if (!loading && !user) navigate({ to: "/login" }); }, [loading, user, navigate]);

  const { data: bird, isLoading } = useQuery({
    queryKey: ["bird", id],
    queryFn: () => fetchBird({ data: { id } }),
    enabled: !!user,
  });

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (bird?.audio_path) signedAudioUrl(bird.audio_path).then(setAudioUrl);
    if (bird?.notes) setNotes(bird.notes);
  }, [bird?.id]);

  const saveNotes = async () => {
    setSavingNotes(true);
    try {
      await updateNotesFn({ data: { id, notes } });
      toast.success("Notes saved.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSavingNotes(false);
    }
  };

  const remove = async () => {
    if (!confirm("Remove this bird from your collection?")) return;
    try {
      await deleteFn({ data: { id } });
      await qc.invalidateQueries({ queryKey: ["my-birds"] });
      navigate({ to: "/collection" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };

  if (isLoading) return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-5xl px-6 py-20 font-serif italic text-muted-foreground">Opening the page…</main>
    </div>
  );
  if (!bird) return null;

  const eb = (bird.ebird_data ?? {}) as Record<string, any>;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-5xl px-6 py-12">
        <Link to="/collection" className="text-sm font-serif italic text-muted-foreground hover:text-[var(--color-burgundy)]">
          ← back to collection
        </Link>

        <div className="mt-8 grid gap-12 lg:grid-cols-[1.1fr_1fr] items-start">
          <div className="ornate-frame painterly-vignette">
            {bird.image_path ? (
              <img src={publicImageUrl(bird.image_path)!} alt={bird.common_name} className="w-full aspect-square object-cover" />
            ) : (
              <div className="aspect-square flex items-center justify-center bg-muted/40 font-serif italic">no portrait</div>
            )}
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

            {audioUrl && (
              <div className="mt-8">
                <p className="font-serif italic text-sm text-muted-foreground mb-2">The recording you captured</p>
                <audio controls src={audioUrl} className="w-full" />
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
                  disabled={savingNotes}
                  className="rounded-sm bg-[var(--color-ink)] px-5 py-2 font-serif text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)] disabled:opacity-50"
                >
                  {savingNotes ? "…" : "Save notes"}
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
                  {(bird.alternates as any[]).map((a, i) => (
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
