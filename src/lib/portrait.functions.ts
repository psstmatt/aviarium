import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Schema = z.object({
  commonName: z.string().min(1).max(200),
  scientificName: z.string().min(1).max(200),
});

/**
 * Generates a Renaissance-style oil painting of a bird via Lovable AI,
 * uploads it to the public bird-images bucket, and returns the storage path.
 */
export const generateBirdPortrait = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Schema.parse(input))
  .handler(async ({ data, context }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("LOVABLE_API_KEY missing");

    const prompt = `A Renaissance oil painting portrait of a ${data.commonName} (${data.scientificName}), in the style of a 16th century Northern Renaissance natural history illustration. The bird perches on a gilded branch among leafy ivy and pomegranates. Warm chiaroscuro lighting, deep umber and burgundy background, aged varnish, visible brushstrokes, painterly atmosphere, museum quality. Centered composition, the bird rendered with anatomical accuracy and dignified pose.`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: prompt }],
        modalities: ["image", "text"],
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Portrait generation failed (${res.status}): ${t.slice(0, 200)}`);
    }

    const payload = await res.json();
    const images = payload.choices?.[0]?.message?.images;
    const dataUrl: string | undefined = images?.[0]?.image_url?.url;
    if (!dataUrl) throw new Error("No image returned");

    const base64 = dataUrl.split(",")[1] ?? "";
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

    const { supabase, userId } = context;
    const path = `${userId}/${Date.now()}-${data.scientificName.replace(/\W+/g, "-").toLowerCase()}.png`;

    const { error: upErr } = await supabase.storage
      .from("bird-images")
      .upload(path, bytes, { contentType: "image/png", upsert: false });
    if (upErr) throw new Error(`Upload failed: ${upErr.message}`);

    return { path };
  });
