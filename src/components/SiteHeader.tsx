import { Link } from "@tanstack/react-router";
import featherLogo from "@/assets/logo-feather.png";

export function SiteHeader() {
  return (
    <header className="relative z-10 border-b border-border/60 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="group flex items-center gap-3">
          <img
            src={featherLogo}
            alt=""
            aria-hidden="true"
            width={1024}
            height={1024}
            className="h-9 w-9 object-contain -rotate-12 transition-transform group-hover:rotate-0"
          />
          <span className="font-serif text-2xl tracking-tight text-[var(--color-ink)] group-hover:text-[var(--color-burgundy)] transition-colors">
            Aviarium
          </span>
        </Link>
        <nav className="flex items-center gap-8 font-serif text-base">
          <Link
            to="/identify"
            className="relative py-1 hover:text-[var(--color-burgundy)] transition-colors data-[status=active]:text-[var(--color-burgundy)] data-[status=active]:after:scale-x-100 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-px after:bg-[var(--color-burgundy)] after:scale-x-0 after:origin-left after:transition-transform"
          >
            Identify
          </Link>
          <Link
            to="/collection"
            className="relative py-1 hover:text-[var(--color-burgundy)] transition-colors data-[status=active]:text-[var(--color-burgundy)] data-[status=active]:after:scale-x-100 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-px after:bg-[var(--color-burgundy)] after:scale-x-0 after:origin-left after:transition-transform"
          >
            Collection
          </Link>
        </nav>
      </div>
      <div className="gilt-divider" />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60">
      <div className="gilt-divider" />
      <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-muted-foreground font-serif italic">
        <p>
          Aviarium &mdash; a painted ledger of birdsong. Species data courtesy of the{" "}
          <a className="ink-link" href="https://ebird.org/" target="_blank" rel="noreferrer">
            Cornell Lab of Ornithology · eBird
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
