import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Schema = z.object({
  commonName: z.string().min(1).max(200),
  scientificName: z.string().min(1).max(200),
});

/**
 * Generates a Renaissance-style oil painting of an isolated bird on a clean
 * white background — so it can be blended onto the parchment UI with
 * mix-blend-multiply. Returns a data URL.
 */
export const generateBirdPortrait = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Schema.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("LOVABLE_API_KEY missing");

    const prompt = `A Renaissance natural-history illustration of a single ${data.commonName} (${data.scientificName}), shown in dignified profile pose. Painted in the style of a 16th-century ornithological plate by Ulisse Aldrovandi: precise anatomy, fine feather detail, soft warm oil-painting brushwork, deep umber and burgundy plumage tones where appropriate. The bird is the ONLY subject — no branch, no foliage, no frame, no background scenery. Pure plain solid white background (#ffffff), evenly lit, no shadows, no gradient, no texture. The bird is centered and fully visible with comfortable margin.`;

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

    return { dataUrl };
  });
