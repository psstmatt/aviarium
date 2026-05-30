import { Link, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader() {
  const { user } = useAuth();
  const router = useRouter();

  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  };

  return (
    <header className="relative z-10 border-b border-border/60 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="group flex items-center gap-3">
          <svg viewBox="0 0 32 32" className="h-8 w-8 text-[var(--color-gold)]" fill="currentColor">
            <path d="M16 3c-2 4-6 5-10 5 4 2 5 6 5 10 1-3 4-5 7-5 0 3 2 6 5 7-3 1-5 4-5 7-1-3-4-5-7-5 0 3-2 6-5 7 3 1 5 4 5 7 1-3 4-5 7-5 0 4 4 5 8 5-4 0-8 1-8 5-1-4-5-5-8-5 0 4-4 5-8 5 4 0 8 1 8 5 1-4 5-5 8-5z" opacity=".15"/>
            <circle cx="16" cy="16" r="3.5" />
          </svg>
          <span className="font-serif text-2xl tracking-tight text-[var(--color-ink)] group-hover:text-[var(--color-burgundy)] transition-colors">
            Aviarium
          </span>
        </Link>
        <nav className="flex items-center gap-7 font-serif text-base">
          <Link to="/" className="hover:text-[var(--color-burgundy)]" activeOptions={{ exact: true }} activeProps={{ className: "text-[var(--color-burgundy)] italic" }}>
            Home
          </Link>
          <Link to="/identify" className="hover:text-[var(--color-burgundy)]" activeProps={{ className: "text-[var(--color-burgundy)] italic" }}>
            Identify
          </Link>
          <Link to="/collection" className="hover:text-[var(--color-burgundy)]" activeProps={{ className: "text-[var(--color-burgundy)] italic" }}>
            Collection
          </Link>
          {user ? (
            <button onClick={signOut} className="text-sm text-muted-foreground hover:text-[var(--color-burgundy)]">
              Sign out
            </button>
          ) : (
            <Link to="/login" className="rounded-sm border border-[var(--color-gold)]/60 px-3 py-1 text-sm hover:bg-[var(--color-gold)]/10">
              Sign in
            </Link>
          )}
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
