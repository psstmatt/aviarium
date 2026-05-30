import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/use-auth";
import { getMyBirds } from "@/lib/birds.functions";
import { publicImageUrl } from "@/lib/storage";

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
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const fetchBirds = useServerFn(getMyBirds);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  const { data: birds, isLoading } = useQuery({
    queryKey: ["my-birds", user?.id],
    queryFn: () => fetchBirds(),
    enabled: !!user,
  });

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

        {isLoading && <p className="font-serif italic text-muted-foreground">Opening the cabinet…</p>}

        {!isLoading && (!birds || birds.length === 0) && (
          <div className="text-center py-20">
            <p className="font-serif italic text-xl text-muted-foreground">Your ledger is empty.</p>
            <Link to="/identify" className="mt-6 inline-block rounded-sm bg-[var(--color-ink)] px-7 py-3 font-serif text-lg text-[var(--color-parchment)] hover:bg-[var(--color-burgundy)]">
              Identify your first bird
            </Link>
          </div>
        )}

        {birds && birds.length > 0 && (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {birds.map((b) => (
              <Link
                key={b.id}
                to="/birds/$id"
                params={{ id: b.id }}
                className="group block ornate-frame painterly-vignette hover:translate-y-[-3px] transition-transform"
              >
                {b.image_path ? (
                  <img
                    src={publicImageUrl(b.image_path)!}
                    alt={b.common_name}
                    className="w-full aspect-square object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="aspect-square flex items-center justify-center bg-muted/40 font-serif italic text-muted-foreground">no portrait</div>
                )}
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
