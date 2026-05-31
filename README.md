# Aviarium

> *Cantus Avium* — a painted ledger of birdsong.

Record a birdcall on your phone. Aviarium listens, names the singer, paints its
portrait in oil on aged parchment, and tucks it into your personal cabinet of
curiosities. Part field guide, part Renaissance bestiary, part GitHub-streak
chart for the birds that visit your window.

### 🪶 [Play with it → aviarium.lovable.app](https://aviarium.lovable.app)

No login required. Bring a bird, or borrow one of ours.

---

## A small tour

### Listen to the wild, name the singer.

![Aviarium homepage — feather logo, Cantus Avium tagline, and a fan of recently heard birds](docs/screenshots/home.png)

### Record a 15-second song — or upload one.

![Identify page — a burgundy waveform above a Begin recording button](docs/screenshots/identify.png)

### The painted ledger.

Your collection sits in a cabinet, sized and arranged by how often each species
has visited. Drag them around. They settle politely.

![Collection page — owl, blue jay, hummingbird, cardinal, hawk, heron, robin and more, scattered across parchment](docs/screenshots/collection.png)

### One bird, one page, one year of sightings.

Every bird gets a portrait, a field-notes box, and a GitHub-style heatmap of
when it's been heard around you.

![Great Horned Owl detail page — large oil portrait, field notes, and a burgundy activity heatmap titled "A year of sightings"](docs/screenshots/bird-detail.png)

---

## How it works

1. **Identify** — your recording goes to Gemini, which lists the most likely
   candidates with confidence scores.
2. **Enrich** — top match is cross-referenced with the **Cornell Lab of
   Ornithology / eBird** taxonomy for family, order, and species code.
3. **Paint** — Nano Banana renders a Renaissance-style oil portrait on
   parchment, signed *Aviarium*.
4. **Collect** — everything is saved to your browser, ready to be dragged
   around the cabinet.

## Built with

- [TanStack Start](https://tanstack.com/start) + React 19 + Vite
- Tailwind CSS v4 with a hand-tuned parchment / burgundy / gold palette
- Lovable Cloud (Supabase under the hood) for server functions
- Lovable AI Gateway for identification (Gemini) and portraiture (Nano Banana)
- eBird API for taxonomy

## Local development

```bash
bun install
bun dev
```

Then visit `http://localhost:3000`.

---

*Aviarium — a painted ledger of birdsong. Species data courtesy of the
Cornell Lab of Ornithology · eBird.*
