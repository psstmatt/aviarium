import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { useRecorder } from "@/hooks/use-recorder";
import { useAuth } from "@/hooks/use-auth";
import { identifyBird, enrichSpecies, saveBird } from "@/lib/birds.functions";
import { generateBirdPortrait } from "@/lib/portrait.functions";
import { blobToBase64, uploadAudio, publicImageUrl } from "@/lib/storage";

export const Route = createFileRoute("/identify")({
  head: () => ({
    meta: [
      { title: "Identify a birdcall · Aviarium" },
      { name: "description", content: "Record the song around you. Aviarium will name the singer." },
    ],
  }),
  component: Identify,
});

type Candidate = {
  common_name: string;
  scientific_name: string;
  family?: string;
  confidence: number;
  reasoning?: string;
};

function Identify() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const rec = useRecorder(15);
  const identifyFn = useServerFn(identifyBird);
  const enrichFn = useServerFn(enrichSpecies);
  const saveFn = useServerFn(saveBird);
  const portraitFn = useServerFn(generateBirdPortrait);

  const [busy, setBusy] = useState<null | string>(null);
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [ebird, setEbird] = useState<any>(null);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [audioPath, setAudioPath] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  const reset = () => {
    rec.reset();
    setCandidates(null);
    setSelected(null);
    setEbird(null);
    setImagePath(null);
    setAudioPath(null);
  };

  const onUpload = async (file: File) => {
    if (!user) return;
    rec.reset();
    await runIdentify(file);
  };

  const runIdentify = async (audio: Blob) => {
    if (!user) return;
    setCandidates(null); setSelected(null); setEbird(null); setImagePath(null);
    setBusy("Uploading recording…");
    try {
      const path = await uploadAudio(user.id, audio);
      setAudioPath(path);
      setBusy("Listening to the song…");
      const b64 = await blobToBase64(audio);
      const { candidates } = await identifyFn({ data: { audioBase64: b64, mimeType: audio.type || "audio/webm" } });
      if (!candidates.length) {
        toast.error("No bird detected. Try a clearer recording.");
        setBusy(null);
        return;
      }
      setCandidates(candidates);
      await pick(candidates[0]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Identification failed");
      setBusy(null);
    }
  };

  const pick = async (c: Candidate) => {
    setSelected(c);
    setEbird(null);
    setImagePath(null);
    setBusy("Consulting the eBird archives…");
    try {
      const enriched = await enrichFn({ data: { scientificName: c.scientific_name } });
      setEbird(enriched.data);
      setBusy("Painting the portrait in oil…");
      const portrait = await portraitFn({ data: { commonName: c.common_name, scientificName: c.scientific_name } });
      setImagePath(portrait.path);
      setBusy(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Enrichment failed");
      setBusy(null);
    }
  };

  const save = async () => {
    if (!selected) return;
    setBusy("Inscribing into your ledger…");
    try {
      const row = await saveFn({
        data: {
          common_name: selected.common_name,
          scientific_name: selected.scientific_name,
          species_code: ebird?.speciesCode ?? null,
          family: selected.family ?? ebird?.familyComName ?? null,
          confidence: selected.confidence,
          alternates: (candidates ?? []).filter((c) => c !== selected),
          ebird_data: ebird ?? null,
          audio_path: audioPath,
          image_path: imagePath,
        },
      });
      toast.success(`${selected.common_name} added to your collection.`);
      navigate({ to: "/birds/$id", params: { id: row.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl px-6 py-14">
        <p className="font-serif italic text-[var(--color-burgundy)]">Capitulum I</p>
        <h1 className="mt-2">Identify a birdcall</h1>
        <p className="mt-4 font-serif italic text-muted-foreground max-w-xl">
          Hold still. Tap the brass horn and let the song come. Aviarium will listen for up to fifteen seconds.
        </p>

        <div className="mt-12 ornate-frame">
          <div className="flex flex-col items-center gap-6 py-10">
            {/* Waveform */}
            <div className="flex h-24 items-center gap-1">
              {Array.from({ length: 32 }).map((_, i) => {
                const h = rec.state === "recording"
                  ? 20 + Math.abs(Math.sin((Date.now() / 120) + i)) * 60 * (0.4 + rec.level)
                  : 20 + (i % 5) * 4;
                return (
                  <div
                    key={i}
                    className="w-1.5 rounded-full bg-[var(--color-burgundy)]/70"
                    style={{ height: `${h}px`, opacity: rec.state === "recording" ? 0.9 : 0.35, transition: "height .1s" }}
                  />
                );
              })}
            </div>

            {rec.state !== "recording" ? (
              <button
                onClick={rec.start}
                disabled={!!busy}
                className="rounded-full bg-[var(--color-ink)] px-10 py-5 font-serif text-xl text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)] disabled:opacity-50"
              >
                {rec.blob ? "Record again" : "Begin recording"}
              </button>
            ) : (
              <button
                onClick={rec.stop}
                className="rounded-full bg-[var(--color-burgundy)] px-10 py-5 font-serif text-xl text-[var(--color-parchment)]"
              >
                Stop · {rec.elapsed.toFixed(1)}s
              </button>
            )}

            <label className="font-serif italic text-sm text-muted-foreground cursor-pointer hover:text-[var(--color-burgundy)]">
              or upload an audio file
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
              />
            </label>

            {rec.blob && rec.state === "stopped" && !candidates && (
              <div className="flex flex-col items-center gap-3">
                <audio controls src={URL.createObjectURL(rec.blob)} />
                <button onClick={() => runIdentify(rec.blob!)} className="rounded-sm bg-[var(--color-gold)] px-6 py-2 font-serif text-[var(--color-ink)] hover:bg-[var(--color-gold)]/80">
                  Identify this song
                </button>
              </div>
            )}
          </div>
        </div>

        {busy && (
          <p className="mt-8 text-center font-serif italic text-[var(--color-burgundy)]">{busy}</p>
        )}

        {candidates && selected && (
          <section className="mt-14">
            <div className="gilt-divider mb-10" />
            <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
              <div className="ornate-frame painterly-vignette">
                {imagePath ? (
                  <img src={publicImageUrl(imagePath)!} alt={selected.common_name} className="w-full aspect-square object-cover" />
                ) : (
                  <div className="aspect-square flex items-center justify-center bg-muted/40">
                    <p className="font-serif italic text-muted-foreground">painting…</p>
                  </div>
                )}
              </div>
              <div>
                <p className="font-serif italic text-[var(--color-burgundy)]">Identified, with {(selected.confidence * 100).toFixed(0)}% confidence</p>
                <h2 className="mt-2 font-serif">{selected.common_name}</h2>
                <p className="font-serif italic text-xl text-muted-foreground">{selected.scientific_name}</p>
                {selected.family && (
                  <p className="mt-2 text-sm text-muted-foreground">Family · {selected.family}</p>
                )}
                {ebird && (
                  <dl className="mt-6 grid grid-cols-2 gap-3 text-sm font-serif">
                    {ebird.order && <><dt className="text-muted-foreground">Order</dt><dd>{ebird.order}</dd></>}
                    {ebird.familyComName && <><dt className="text-muted-foreground">Family (common)</dt><dd>{ebird.familyComName}</dd></>}
                    {ebird.speciesCode && <><dt className="text-muted-foreground">eBird code</dt><dd className="font-mono text-xs">{ebird.speciesCode}</dd></>}
                  </dl>
                )}
                {selected.reasoning && (
                  <p className="mt-6 font-serif italic text-muted-foreground border-l-2 border-[var(--color-gold)]/60 pl-4">
                    “{selected.reasoning}”
                  </p>
                )}

                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    onClick={save}
                    disabled={!!busy || !imagePath}
                    className="rounded-sm bg-[var(--color-ink)] px-6 py-2.5 font-serif text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)] disabled:opacity-50"
                  >
                    Add to collection
                  </button>
                  <button onClick={reset} className="rounded-sm border border-border px-6 py-2.5 font-serif hover:bg-muted">
                    Discard
                  </button>
                </div>

                {candidates.length > 1 && (
                  <div className="mt-10">
                    <p className="font-serif text-sm text-muted-foreground uppercase tracking-widest">Or perhaps</p>
                    <ul className="mt-3 space-y-2">
                      {candidates.filter((c) => c !== selected).map((c) => (
                        <li key={c.scientific_name}>
                          <button
                            onClick={() => pick(c)}
                            className="text-left ink-link"
                          >
                            {c.common_name} <span className="italic text-muted-foreground">({c.scientific_name})</span> &middot; {(c.confidence * 100).toFixed(0)}%
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        <p className="mt-16 text-center font-serif italic text-sm text-muted-foreground">
          Want to see what you've gathered? <Link to="/collection" className="ink-link">Your collection awaits.</Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
