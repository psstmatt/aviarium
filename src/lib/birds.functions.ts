import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const IdentifySchema = z.object({
  audioBase64: z.string().min(100).max(20_000_000),
  mimeType: z.string().max(64).default("audio/webm"),
});

type Candidate = {
  common_name: string;
  scientific_name: string;
  family?: string;
  confidence: number;
  reasoning?: string;
};

export const identifyBird = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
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
  .middleware([requireSupabaseAuth])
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

const SaveSchema = z.object({
  common_name: z.string().min(1).max(200),
  scientific_name: z.string().min(1).max(200),
  species_code: z.string().max(40).optional().nullable(),
  family: z.string().max(200).optional().nullable(),
  confidence: z.number().min(0).max(1).optional().nullable(),
  alternates: z.array(z.any()).optional(),
  ebird_data: z.any().optional().nullable(),
  audio_path: z.string().max(500).optional().nullable(),
  image_path: z.string().max(500).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const saveBird = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => SaveSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("birds")
      .insert({ ...data, user_id: userId })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const getMyBirds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("birds")
      .select("*")
      .order("captured_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getBird = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: row, error } = await supabase.from("birds").select("*").eq("id", data.id).maybeSingle();
    if (error) throw new Error(error.message);
    return row;
  });

export const updateBirdNotes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), notes: z.string().max(2000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase.from("birds").update({ notes: data.notes }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteBird = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase.from("birds").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
