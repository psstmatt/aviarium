import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const IdentifySchema = z.object({
  audioBase64: z.string().min(100).max(20_000_000),
  mimeType: z.string().max(64).default("audio/webm"),
});

export type Candidate = {
  common_name: string;
  scientific_name: string;
  family?: string;
  confidence: number;
  reasoning?: string;
};

export const identifyBird = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => IdentifySchema.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("LOVABLE_API_KEY missing");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You are an expert ornithologist. Given an audio recording of a bird call, identify the top candidate species. Use the provided tool to return your structured answer. If no bird call is audible, return an empty candidates array.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Identify the bird in this recording. Provide up to 3 candidates ranked by confidence (0-1)." },
              {
                type: "input_audio",
                input_audio: { data: data.audioBase64, format: data.mimeType.includes("mp3") ? "mp3" : "wav" },
              },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "report_bird_candidates",
              description: "Return ranked bird species candidates",
              parameters: {
                type: "object",
                properties: {
                  candidates: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        common_name: { type: "string" },
                        scientific_name: { type: "string" },
                        family: { type: "string" },
                        confidence: { type: "number" },
                        reasoning: { type: "string" },
                      },
                      required: ["common_name", "scientific_name", "confidence"],
                    },
                  },
                },
                required: ["candidates"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "report_bird_candidates" } },
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      if (res.status === 429) throw new Error("Rate limit reached. Please try again in a moment.");
      if (res.status === 402) throw new Error("AI credits exhausted. Add funds in workspace settings.");
      throw new Error(`Identification failed (${res.status}): ${t.slice(0, 200)}`);
    }

    const payload = await res.json();
    const call = payload.choices?.[0]?.message?.tool_calls?.[0];
    if (!call) return { candidates: [] as Candidate[] };
    try {
      const parsed = JSON.parse(call.function.arguments);
      return { candidates: (parsed.candidates ?? []) as Candidate[] };
    } catch {
      return { candidates: [] as Candidate[] };
    }
  });

const EnrichSchema = z.object({
  scientificName: z.string().min(2).max(120),
});

export const enrichSpecies = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => EnrichSchema.parse(input))
  .handler(async ({ data }) => {
    const key = process.env.EBIRD_API_KEY;
    if (!key) return { data: null, error: "eBird API key not configured" };

    try {
      const url = `https://api.ebird.org/v2/ref/taxonomy/ebird?fmt=json&species=${encodeURIComponent(data.scientificName)}`;
      const res = await fetch(url, { headers: { "X-eBirdApiToken": key } });
      if (!res.ok) return { data: null, error: `eBird ${res.status}` };
      const body = await res.json();
      return { data: Array.isArray(body) && body.length > 0 ? body[0] : null, error: null };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e.message : "eBird fetch failed" };
    }
  });

// Only expose availability. API keys are read inside server handlers.
export const birdServices = createServerFn({method:"GET"}).handler(async () => ({
  cloud: Boolean(process.env.LOVABLE_API_KEY),
  ebird: Boolean(process.env.EBIRD_API_KEY),
}));
