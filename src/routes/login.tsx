import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in · Aviarium" },
      { name: "description", content: "Sign in to begin your painted ledger of birdsong." },
    ],
  }),
  component: import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ? Login : () => <div><SiteHeader/><main className="mx-auto text-center max-w-md py-24 font-serif"><h1>Aviarium</h1><p className="mt-6">Your private ledger is saved in this browser.</p><Link className="ink-link" to="/collection">Open collection</Link></main></div>,
});

function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("Check your email to confirm your account.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/collection" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const googleSignIn = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) toast.error(result.error.message ?? "Google sign-in failed");
    if (result.redirected) return;
    navigate({ to: "/collection" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="ornate-frame w-full max-w-md">
          <div className="px-2 py-2">
            <h1 className="font-serif text-4xl text-center">{mode === "signin" ? "Welcome back" : "Begin your ledger"}</h1>
            <p className="mt-2 text-center font-serif italic text-muted-foreground">
              {mode === "signin" ? "Sign in to your aviarium." : "Create an account to start collecting."}
            </p>

            <button
              onClick={googleSignIn}
              className="mt-8 w-full rounded-sm border border-[var(--color-gold)]/70 bg-card py-2.5 font-serif text-base hover:bg-[var(--color-gold)]/10"
            >
              Continue with Google
            </button>

            <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
              <div className="flex-1 border-t border-border" /> or <div className="flex-1 border-t border-border" />
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="font-serif text-sm">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 font-serif"
                />
              </div>
              <div>
                <label className="font-serif text-sm">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-input bg-background px-3 py-2 font-serif"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-sm bg-[var(--color-ink)] py-2.5 font-serif text-base text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)] disabled:opacity-50"
              >
                {busy ? "…" : mode === "signin" ? "Sign in" : "Create account"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm font-serif italic">
              {mode === "signin" ? "New here? " : "Already enrolled? "}
              <button onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="ink-link">
                {mode === "signin" ? "Create an account" : "Sign in"}
              </button>
            </p>
            <p className="mt-4 text-center">
              <Link to="/" className="text-xs text-muted-foreground hover:text-[var(--color-burgundy)]">
                ← back to home
              </Link>
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
