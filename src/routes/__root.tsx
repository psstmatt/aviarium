import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { supabase } from "@/integrations/supabase/client";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-7xl">404</h1>
        <p className="mt-4 font-serif italic text-muted-foreground">This page has flown the nest.</p>
        <Link to="/" className="mt-6 inline-block ink-link">Return home</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-3xl">A page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground italic">{error.message}</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-6 rounded-sm border border-[var(--color-gold)]/60 px-4 py-2 hover:bg-[var(--color-gold)]/10"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Aviarium — A Painted Ledger of Birdsong" },
      { name: "description", content: "Record a birdcall, identify the singer, and collect Renaissance-painted portraits of every bird you meet." },
      { property: "og:title", content: "Aviarium — A Painted Ledger of Birdsong" },
      { property: "og:description", content: "Record a birdcall, identify the singer, and collect Renaissance-painted portraits of every bird you meet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Aviarium — A Painted Ledger of Birdsong" },
      { name: "twitter:description", content: "Record a birdcall, identify the singer, and collect Renaissance-painted portraits of every bird you meet." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/0013cbc6-b1ad-4137-b0bf-917ab28fce43/id-preview-705facb9--2ce37c1d-1e6e-41b4-8f86-7f318df1c6ba.lovable.app-1780176981662.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/0013cbc6-b1ad-4137-b0bf-917ab28fce43/id-preview-705facb9--2ce37c1d-1e6e-41b4-8f86-7f318df1c6ba.lovable.app-1780176981662.png" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      router.invalidate();
      queryClient.invalidateQueries();
    });
    return () => subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster position="top-center" toastOptions={{ style: { fontFamily: "var(--font-serif)" } }} />
    </QueryClientProvider>
  );
}
