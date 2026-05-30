
# Birdsong — Renaissance Bird Identifier

A dreamy, painterly multi-page app where you record a bird call, an AI identifies the species, eBird enriches the data, and the bird gets added to your personal collection — all dressed in Renaissance oil-painting aesthetics.

## Pages

- `/` — Home: full-bleed painterly hero (a Renaissance-style finch among gilded foliage), introduces the app, big "Identify a bird" CTA, recent additions strip.
- `/identify` — Record/upload audio. Waveform visualizer, "Listen" button (record from mic up to 15s) or upload `.mp3/.wav/.m4a`. Streams to backend → returns top match + 2 alternatives with confidence + painted portrait + eBird facts. "Add to collection" button.
- `/collection` — User's personal gallery of identified birds. Painterly card grid (like a museum wall). Filters by family/date. Empty state encourages first capture.
- `/birds/$id` — Detail view of one collected bird: large illustration, species facts (taxonomy, habitat, range) from eBird, the original audio playback, date captured, personal notes field.
- `/login` — Email/password + Google sign-in.

Root layout: shared painterly header with serif wordmark, parchment-textured nav, footer credit to Cornell Lab eBird.

## Design direction

- **Palette:** aged parchment cream, deep umber, burgundy, sage, antique gold accents. All tokens in `src/styles.css` (oklch).
- **Typography:** `Cormorant Garamond` (display serif) for headings, `EB Garamond` for body — loaded via Google Fonts.
- **Texture:** subtle paper-grain background, soft vignettes, gold-leaf dividers, ornate frame borders around bird illustrations.
- **Motion:** slow fade-ins, hover lifts; waveform pulses like brushstrokes.
- **Illustrations:** Each bird detail page renders an AI-generated Renaissance oil portrait of the species (generated on first ID, cached in storage). Hero + a few decorative ornaments also generated.

## Tech / data flow

1. **Lovable Cloud** enabled for auth + database + storage.
2. **Auth:** Email/password + Google (Lovable broker). `_authenticated` layout guards `/collection` and `/birds/$id`.
3. **Tables**
   - `birds` (per-user): `id, user_id, common_name, scientific_name, species_code, family, confidence, ebird_data jsonb, audio_path, image_path, notes, captured_at`
   - Storage buckets: `bird-audio` (private, per-user RLS), `bird-images` (public).
4. **Server functions** (`createServerFn`):
   - `identifyBird({ audioBase64 })` → calls Lovable AI (`google/gemini-2.5-pro`, multimodal audio input) with a prompt asking for top 3 candidate species with confidence; returns structured JSON via tool calling.
   - `enrichSpecies({ scientificName })` → calls eBird API v2 (`/ref/taxonomy/ebird?species=...`) using `EBIRD_API_KEY` secret; returns taxonomy + recent observation regions.
   - `generateBirdPortrait({ species })` → server route streaming image-gen (`openai/gpt-image-2`) with Renaissance oil-painting prompt; stores result in `bird-images` bucket.
   - `saveBird(...)` / `getMyBirds()` / `getBird(id)` — RLS-scoped via `requireSupabaseAuth`.
5. **Audio capture:** browser `MediaRecorder` → blob → base64 → server fn.

## Secrets needed

- `EBIRD_API_KEY` — user requests free key at https://ebird.org/api/keygen (I'll prompt via `add_secret`).
- `LOVABLE_API_KEY` — auto-provisioned with Cloud.

## Caveats

- Audio ID via Gemini is best-effort; it's not Merlin. Quality depends on recording. UI will show confidence and alternates honestly.
- eBird API doesn't do audio ID — it's used purely for species metadata enrichment after Gemini's guess.

## Build order

1. Enable Lovable Cloud; create schema + storage buckets + RLS.
2. Add fonts, palette, paper texture, design tokens.
3. Build auth (login route, `_authenticated` layout, root auth listener).
4. Build `/identify` with recorder + identify server fn.
5. Build `/collection` and `/birds/$id`.
6. Build painterly `/` home + generate hero illustration.
7. Wire eBird enrichment + portrait generation.
8. Polish: empty states, error toasts, og:image per route.
