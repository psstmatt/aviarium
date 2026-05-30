import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { useCollection } from "@/hooks/use-collection";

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

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-14">
        <p className="font-serif italic text-[var(--color-burgundy)]">Capitulum II</p>
        <h1 className="mt-2">Your collection</h1>
        <p className="mt-4 font-serif italic text-muted-foreground max-w-xl">
          A painted ledger of every bird you've named. Click a frame to study its plumage.
        </p>

        <div className="gilt-divider my-10" />

        {!ready && <p className="font-serif italic text-muted-foreground">Opening the cabinet…</p>}

        {ready && birds.length === 0 && (
          <div className="text-center py-20">
            <p className="font-serif italic text-xl text-muted-foreground">Your ledger is empty.</p>
            <Link to="/identify" className="mt-6 inline-block rounded-sm bg-[var(--color-ink)] px-7 py-3 font-serif text-lg text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)]">
              Identify your first bird
            </Link>
          </div>
        )}

        {birds.length > 0 && (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {birds.map((b) => (
              <Link
                key={b.id}
                to="/birds/$id"
                params={{ id: b.id }}
                className="group block painterly-vignette hover:translate-y-[-3px] transition-transform"
              >
                <div className="aspect-square flex items-center justify-center p-4">
                  {b.image_data_url ? (
                    <img
                      src={b.image_data_url}
                      alt={b.common_name}
                      className="w-full h-full object-contain bird-portrait"
                      loading="lazy"
                    />
                  ) : (
                    <DemoBirdGlyph name={b.common_name} />
                  )}
                </div>
                <div className="pt-3 text-center">
                  <p className="font-serif text-xl">{b.common_name}</p>
                  <p className="font-serif italic text-sm text-muted-foreground">{b.scientific_name}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function DemoBirdGlyph({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 120 120" className="w-3/4 h-3/4 text-[var(--color-burgundy)]/70" fill="currentColor" aria-label={name}>
      <path d="M88 38c-6-4-14-5-22-3-12 3-22 12-26 24-2 6-2 12 0 18l-8 4c-1 1-1 3 1 3h36c14 0 26-10 28-24 1-6-1-12-5-16l8-8c1-1 0-3-2-2l-10 4z" />
      <circle cx="80" cy="44" r="2.5" fill="var(--color-parchment)" />
    </svg>
  );
}
