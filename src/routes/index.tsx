import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { useCollection } from "@/hooks/use-collection";
import type { CollectedBird } from "@/lib/collection";
import featherLogo from "@/assets/logo-feather.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aviarium — A Painted Ledger of Birdsong" },
      { name: "description", content: "Record a birdcall, identify the singer, and collect Renaissance-painted portraits of every bird you meet." },
      { property: "og:title", content: "Aviarium — A Painted Ledger of Birdsong" },
      { property: "og:description", content: "Identify wild birds by their song and build a painterly personal collection." },
    ],
  }),
  component: Home,
});

type FrequencyEntry = { bird: CollectedBird; count: number; width: number };

function Home() {
  const { birds } = useCollection();

  const cluster = useMemo<FrequencyEntry[]>(() => {
    if (birds.length === 0) return [];
    const groups = new Map<string, { bird: CollectedBird; count: number; latest: string }>();
    for (const b of birds) {
      const key = b.species_code || b.scientific_name || b.common_name;
      const existing = groups.get(key);
      if (!existing) {
        groups.set(key, { bird: b, count: 1, latest: b.captured_at });
      } else {
        existing.count += 1;
        if (b.captured_at > existing.latest) {
          existing.latest = b.captured_at;
          existing.bird = b;
        }
      }
    }
    const ranked = [...groups.values()]
      .sort((a, b) => b.count - a.count || (a.latest < b.latest ? 1 : -1))
      .slice(0, 8);
    const counts = ranked.map((r) => r.count);
    const min = Math.min(...counts);
    const max = Math.max(...counts);
    const sized = ranked.map((r) => {
      const t = max === min ? 0.5 : (r.count - min) / (max - min);
      const raw = 56 + t * (128 - 56);
      const width = Math.round(raw / 4) * 4;
      return { bird: r.bird, count: r.count, width };
    });
    // Centered fan: largest in middle, alternate outward
    const ordered: FrequencyEntry[] = [];
    sized.forEach((entry, i) => {
      if (i === 0) ordered.push(entry);
      else if (i % 2 === 1) ordered.push(entry); // right
      else ordered.unshift(entry); // left
    });
    return ordered;
  }, [birds]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-6 pt-20 pb-12 text-center">
          <img
            src={featherLogo}
            alt=""
            aria-hidden="true"
            width={1024}
            height={1024}
            className="mx-auto h-24 w-24 object-contain -rotate-12"
          />
          <p className="mt-6 font-serif italic text-[var(--color-burgundy)] tracking-wide">
            Anno Domini · Avium Cantus
          </p>
          <h1 className="mt-3 font-serif">
            Listen to the wild,{" "}
            <span className="italic text-[var(--color-burgundy)]">name the singer.</span>
          </h1>
          <p className="mt-6 mx-auto max-w-xl font-serif text-lg text-muted-foreground">
            Record a birdcall and Aviarium paints the singer into your personal cabinet
            of curiosities &mdash; in oil, on aged parchment.
          </p>
          <div className="mt-10">
            <Link
              to="/identify"
              className="inline-block rounded-sm bg-[var(--color-ink)] px-8 py-3.5 font-serif text-lg text-[var(--color-parchment)] shadow-lg hover:bg-[var(--color-burgundy)] transition-colors"
            >
              Identify a birdcall
            </Link>
          </div>
        </section>

        {cluster.length > 0 && (
          <section className="mx-auto max-w-3xl px-6 pb-20 text-center">
            <div className="gilt-divider mx-auto max-w-md mb-10" />
            <p className="font-serif italic text-sm text-muted-foreground tracking-wide uppercase">
              Heard recently
            </p>
            <Link
              to="/collection"
              className="mt-6 flex items-end justify-center"
            >
              {cluster.map((entry, i) => (
                <span
                  key={entry.bird.id}
                  className="bird-portrait inline-block transition-transform hover:-translate-y-1 hover:z-50"
                  style={{
                    width: `${entry.width}px`,
                    marginInline: i === 0 ? 0 : "-8px",
                    zIndex: entry.count,
                  }}
                  title={`${entry.bird.common_name} × ${entry.count}`}
                >
                  {entry.bird.image_data_url && (
                    <img
                      src={entry.bird.image_data_url}
                      alt={entry.bird.common_name}
                      className="w-full h-auto"
                      loading="lazy"
                    />
                  )}
                </span>
              ))}
            </Link>
            <Link
              to="/collection"
              className="mt-6 inline-block font-serif italic text-[var(--color-burgundy)] hover:text-[var(--color-ink)]"
            >
              View the whole collection &rarr;
            </Link>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
