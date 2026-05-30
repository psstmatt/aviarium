import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { useCollection } from "@/hooks/use-collection";
import { layoutOval } from "@/lib/collage";

export const Route = createFileRoute("/collection")({
  head: () => ({
    meta: [
      { title: "Your collection · Aviarium" },
      { name: "description", content: "Every bird you've named, painted into a personal cabinet." },
    ],
  }),
  component: Collection,
});

function Collection() {
  const { birds, ready } = useCollection();
  const placements = layoutOval(birds);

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
          <div className="relative mx-auto mt-10 w-full aspect-[5/3] max-sm:aspect-[4/5]">
            {birds.map((b, i) => {
              const p = placements[i];
              if (!p) return null;
              return (
                <Link
                  key={b.id}
                  to="/birds/$id"
                  params={{ id: b.id }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 hover:scale-110 hover:-translate-y-[calc(50%+6px)] hover:z-50 bird-portrait"
                  style={{
                    left: `${p.leftPct}%`,
                    top: `${p.topPct}%`,
                    width: `${p.widthPct}%`,
                    zIndex: p.z,
                  }}
                  aria-label={b.common_name}
                >
                  {b.image_data_url ? (
                    <img
                      src={b.image_data_url}
                      alt={b.common_name}
                      className="w-full h-auto select-none"
                      style={{ transform: `rotate(${p.rotateDeg}deg)` }}
                      loading="lazy"
                      draggable={false}
                    />
                  ) : (
                    <div className="aspect-square rounded-full bg-muted/40" />
                  )}
                  <div className="pointer-events-none absolute left-1/2 top-full -translate-x-1/2 mt-1 whitespace-nowrap rounded-sm bg-[var(--color-ink)]/90 px-2 py-0.5 font-serif italic text-xs text-[var(--color-parchment)] opacity-0 group-hover:opacity-100 transition-opacity">
                    {b.common_name}
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {birds.length > 0 && (
          <p className="mt-10 text-center font-serif italic text-sm text-muted-foreground">
            {birds.length} {birds.length === 1 ? "bird" : "birds"} in your ledger · hover to name, click to study
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
