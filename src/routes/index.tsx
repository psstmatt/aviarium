import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import heroImg from "@/assets/hero-bird.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aviarium — A Painted Ledger of Birdsong" },
      { name: "description", content: "Record a birdcall, identify the singer, and collect Renaissance-painted portraits of every bird you meet." },
      { property: "og:title", content: "Aviarium — A Painted Ledger of Birdsong" },
      { property: "og:description", content: "Identify wild birds by their song and build a painterly personal collection." },
      { property: "og:image", content: heroImg },
      { name: "twitter:image", content: heroImg },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[1.05fr_1fr] lg:py-28 items-center">
            <div>
              <p className="font-serif italic text-[var(--color-burgundy)] tracking-wide">
                Anno Domini · Avium Cantus
              </p>
              <h1 className="mt-3 font-serif">
                Listen to the wild,<br />
                <span className="italic text-[var(--color-burgundy)]">name the singer.</span>
              </h1>
              <p className="mt-6 max-w-lg font-serif text-lg text-muted-foreground">
                Hold up your phone to the morning chorus. Aviarium hears the song,
                consults the eBird archives, and paints the bird into your personal
                cabinet of curiosities &mdash; in oil, on aged parchment.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Link
                  to="/identify"
                  className="rounded-sm bg-[var(--color-ink)] px-7 py-3 font-serif text-lg text-[var(--color-parchment)] shadow-lg hover:bg-[var(--color-burgundy)] transition-colors"
                >
                  Identify a birdcall
                </Link>
                <Link to="/collection" className="rounded-sm border border-[var(--color-gold)]/70 px-7 py-3 font-serif text-lg hover:bg-[var(--color-gold)]/10">
                  View your collection
                </Link>
              </div>
            </div>

            <div className="ornate-frame painterly-vignette">
              <img
                src={heroImg}
                alt="Renaissance oil painting of a goldfinch perched among ivy and pomegranates"
                className="w-full aspect-[4/5] object-cover"
              />
            </div>
          </div>
        </section>

        <div className="gilt-divider mx-auto max-w-3xl my-12" />

        {/* How it works */}
        <section className="mx-auto max-w-5xl px-6 py-14">
          <h2 className="text-center font-serif">An ornithologist's ritual, in three movements</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              { n: "I.", t: "Listen", b: "Tap the brass horn. Aviarium records up to fifteen seconds of the song around you." },
              { n: "II.", t: "Discern", b: "An attentive ear matches the call against the chorus of known species, with confidence noted." },
              { n: "III.", t: "Inscribe", b: "The bird is painted in Renaissance oils and bound into your personal ledger." },
            ].map((s) => (
              <div key={s.n} className="text-center">
                <p className="font-serif text-3xl text-[var(--color-gold)]">{s.n}</p>
                <h3 className="mt-2">{s.t}</h3>
                <p className="mt-3 font-serif italic text-muted-foreground">{s.b}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
