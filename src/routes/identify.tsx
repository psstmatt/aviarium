import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { useRecorder } from "@/hooks/use-recorder";
import { identifyBird, enrichSpecies, birdServices, type Candidate } from "@/lib/birds.functions";
import { generateBirdPortrait } from "@/lib/portrait.functions";
import { listenHere } from "@/lib/identify-local";
import feather from "@/assets/logo-feather.png";
import { addBird, blobToBase64, blobToDataUrl, illustratedSpecies } from "@/lib/collection";

export const Route = createFileRoute("/identify")({
  head: () => ({
    meta: [
      { title: "Identify a birdcall · Aviarium" },
      {
        name: "description",
        content: "Record the song around you. Aviarium will name the singer.",
      },
    ],
  }),
  component: Identify,
});

function Identify() {
  const navigate = useNavigate();
  const rec = useRecorder(15);
  const identifyFn = useServerFn(identifyBird);
  const enrichFn = useServerFn(enrichSpecies);
  const portraitFn = useServerFn(generateBirdPortrait);

  const [busy, setBusy] = useState<null | string>(null);
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [ebird, setEbird] = useState<any>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);

  const [services, setServices] = useState({ cloud: false, ebird: false });
  const [cloud, setCloud] = useState(false);
  const [sample, setSample] = useState(false);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    void birdServices()
      .then(setServices)
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!rec.blob) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(rec.blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [rec.blob]);

  const reset = () => {
    rec.reset();
    setCandidates(null);
    setSelected(null);
    setEbird(null);
    setImageDataUrl(null);
    setAudioDataUrl(null);
  };

  const onUpload = async (file: File) => {
    rec.reset();
    await runIdentify(file);
  };

  const runDemo = async () => {
    rec.reset();
    setBusy("Opening a field recording…");
    try {
      const response = await fetch("/models/example.mp3");
      if (!response.ok) throw Error("Sample unavailable");
      await runIdentify(await response.blob(), true);
    } catch {
      setBusy(null);
      toast.error("Couldn’t open the example. Please try again.");
    }
  };

  const runIdentify = async (audio: Blob, example = false) => {
    setSample(example);
    setCandidates(null);
    setSelected(null);
    setEbird(null);
    setImageDataUrl(null);
    setBusy("Listening to the song…");
    try {
      if (audio.size > 15_000_000) throw Error("Choose a recording under 15 MB.");
      const audioUrl = await blobToDataUrl(audio);
      setAudioDataUrl(audioUrl);
      const candidates =
        cloud && services.cloud
          ? (
              await identifyFn({
                data: {
                  audioBase64: await blobToBase64(audio),
                  mimeType: audio.type || "audio/webm",
                },
              })
            ).candidates
          : await listenHere(audio, setBusy);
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
    const plate = illustratedSpecies(c.scientific_name);
    setSelected(c);
    setEbird(plate?.ebird_data ?? null);
    setImageDataUrl(plate?.image_data_url ?? null);
    try {
      if (services.ebird) {
        setBusy("Consulting the eBird archives…");
        const enriched = await enrichFn({ data: { scientificName: c.scientific_name } });
        if (enriched.data) setEbird(enriched.data);
      }
      if (cloud && services.cloud) {
        setBusy("Painting the portrait in oil…");
        const portrait = await portraitFn({
          data: { commonName: c.common_name, scientificName: c.scientific_name },
        });
        setImageDataUrl(portrait.dataUrl);
      }
    } catch {
      toast.message("The online service is unavailable. You can still save this bird.");
    } finally {
      setBusy(null);
    }
  };

  const save = () => {
    if (!selected) return;
    try {
      const row = addBird({
        example: sample,
        common_name: selected.common_name,
        scientific_name: selected.scientific_name,
        species_code: ebird?.speciesCode ?? null,
        family:
          selected.family ??
          illustratedSpecies(selected.scientific_name)?.family ??
          ebird?.familyComName ??
          null,
        confidence: selected.confidence,
        alternates: (candidates ?? [])
          .filter((c) => c !== selected)
          .map((c) => ({
            common_name: c.common_name,
            scientific_name: c.scientific_name,
            confidence: c.confidence,
          })),
        ebird_data: ebird ?? null,
        audio_data_url: audioDataUrl,
        image_data_url: imageDataUrl ?? feather,
        reasoning: selected.reasoning,
      });
      toast.success(`${selected.common_name} added to your collection.`);
      navigate({ to: "/birds/$id", params: { id: row.id } });
    } catch {
      toast.error("This browser has too little storage. Try a shorter recording.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl px-6 py-14">
        {!candidates && (
          <div className="mt-4 ornate-frame">
            <div className="flex flex-col items-center gap-6 py-10">
              {/* Waveform */}
              <div className="flex h-24 items-center gap-1">
                {Array.from({ length: 32 }).map((_, i) => {
                  const h =
                    rec.state === "recording"
                      ? 20 + Math.abs(Math.sin(Date.now() / 120 + i)) * 60 * (0.4 + rec.level)
                      : 20 + (i % 5) * 4;
                  return (
                    <div
                      key={i}
                      className="w-1.5 rounded-full bg-[var(--color-burgundy)]/70"
                      style={{
                        height: `${h}px`,
                        opacity: rec.state === "recording" ? 0.9 : 0.35,
                        transition: "height .1s",
                      }}
                    />
                  );
                })}
              </div>

              {rec.state !== "recording" ? (
                <button
                  onClick={() =>
                    rec
                      .start()
                      .catch(() =>
                        toast.error(
                          "Microphone unavailable. Allow recording or upload a sound file.",
                        ),
                      )
                  }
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
                  disabled={!!busy || rec.state === "recording"}
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void onUpload(file);
                  }}
                />
              </label>

              {rec.state !== "recording" && (
                <>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={runDemo}
                    className="ink-link font-serif italic"
                  >
                    Try a sample birdcall
                  </button>
                  {services.cloud && (
                    <label className="font-serif">
                      <input
                        type="checkbox"
                        checked={cloud}
                        disabled={!!busy}
                        onChange={(e) => setCloud(e.target.checked)}
                      />{" "}
                      Use Lovable AI for identification and new paintings
                    </label>
                  )}
                  <p className="max-w-md text-center font-serif text-sm text-muted-foreground">
                    {cloud ? (
                      "Sends your recording to Lovable AI and uses workspace credits."
                    ) : (
                      <>
                        BirdNET listens on this device. The first analysis downloads about 80 MB.
                        For uploads, it checks the first minute.{" "}
                        <a
                          className="ink-link"
                          href="/models/NOTICE.txt"
                          target="_blank"
                          rel="noreferrer"
                        >
                          Credits
                        </a>
                      </>
                    )}
                  </p>
                </>
              )}
              {rec.blob && rec.state === "stopped" && !candidates && (
                <div className="flex flex-col items-center gap-3">
                  <audio controls src={preview || undefined} />
                  <button
                    disabled={!!busy}
                    onClick={() => runIdentify(rec.blob!)}
                    className="rounded-sm bg-[var(--color-gold)] px-6 py-2 font-serif text-[var(--color-ink)] hover:bg-[var(--color-gold)]/80"
                  >
                    Identify this song
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {busy && (
          <p
            role="status"
            className="mt-8 text-center font-serif italic text-[var(--color-burgundy)]"
          >
            {busy}
          </p>
        )}

        {candidates && selected && (
          <section className="mt-14">
            <div className="gilt-divider mb-10" />
            <div className="grid gap-10 md:grid-cols-[260px_1fr] items-start">
              <div className="flex items-start justify-center">
                {imageDataUrl ? (
                  <img
                    src={imageDataUrl}
                    alt={selected.common_name}
                    className="w-full max-w-[260px] h-auto bird-portrait"
                  />
                ) : (
                  <div className="text-center font-serif italic text-muted-foreground">
                    <img className="mx-auto w-28 bird-portrait" src={feather} alt="" />
                    {busy ? "Preparing…" : "No painted plate yet. You can still save this bird."}
                  </div>
                )}
              </div>
              <div>
                <p className="font-serif italic text-[var(--color-burgundy)]">
                  {sample ? "Sample · " : ""}
                  {cloud ? "Lovable AI" : "BirdNET"} · {(selected.confidence * 100).toFixed(0)}%
                  match
                </p>
                <h2 className="mt-2 font-serif">{selected.common_name}</h2>
                <p className="font-serif italic text-xl text-muted-foreground">
                  {selected.scientific_name}
                </p>
                {selected.family && (
                  <p className="mt-2 text-sm text-muted-foreground">Family · {selected.family}</p>
                )}
                {ebird && (
                  <dl className="mt-6 grid grid-cols-2 gap-3 text-sm font-serif">
                    {ebird.order && (
                      <>
                        <dt className="text-muted-foreground">Order</dt>
                        <dd>{ebird.order}</dd>
                      </>
                    )}
                    {ebird.familyComName && (
                      <>
                        <dt className="text-muted-foreground">Family (common)</dt>
                        <dd>{ebird.familyComName}</dd>
                      </>
                    )}
                    {ebird.speciesCode && (
                      <>
                        <dt className="text-muted-foreground">eBird code</dt>
                        <dd className="font-mono text-xs">{ebird.speciesCode}</dd>
                      </>
                    )}
                  </dl>
                )}
                {audioDataUrl && (
                  <audio
                    className="mt-4 w-full max-w-sm"
                    controls
                    src={audioDataUrl}
                    aria-label="Review recording"
                  />
                )}
                {selected.reasoning && (
                  <p className="mt-6 font-serif italic text-muted-foreground border-l-2 border-[var(--color-gold)]/60 pl-4">
                    “{selected.reasoning}”
                  </p>
                )}

                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    onClick={save}
                    disabled={!!busy}
                    className="rounded-sm bg-[var(--color-ink)] px-6 py-2.5 font-serif text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)] disabled:opacity-50"
                  >
                    Add to collection
                  </button>
                  <button
                    disabled={!!busy}
                    onClick={reset}
                    className="rounded-sm border border-border px-6 py-2.5 font-serif hover:bg-muted"
                  >
                    Discard
                  </button>
                </div>

                {candidates.length > 1 && (
                  <div className="mt-10">
                    <p className="font-serif text-sm text-muted-foreground uppercase tracking-widest">
                      Or perhaps
                    </p>
                    <ul className="mt-3 space-y-2">
                      {candidates
                        .filter((c) => c !== selected)
                        .map((c) => (
                          <li key={c.scientific_name}>
                            <button
                              disabled={!!busy}
                              onClick={() => pick(c)}
                              className="text-left ink-link"
                            >
                              {c.common_name}{" "}
                              <span className="italic text-muted-foreground">
                                ({c.scientific_name})
                              </span>{" "}
                              &middot; {(c.confidence * 100).toFixed(0)}%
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

        {!candidates && (
          <p className="mt-16 text-center font-serif italic text-sm text-muted-foreground">
            Want to see what you've gathered?{" "}
            <Link to="/collection" className="ink-link">
              Your collection awaits.
            </Link>
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
