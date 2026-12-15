# Aviarium

This private ChatGPT Site starts at [the Lovable snapshot](https://github.com/psstmatt/aviarium/tree/1ac9c0f73cf8647568342c4f655e7132250ee8bd). The original README.md describes the Lovable app. This copy retains the TanStack Start routes, original paintings, field recorder, draggable collection and local notes. It has its own URL. No DNS changes or database migrations are needed.

## Run the port

Use Node 22.12 or newer and npm. Install with `npm ci`. Run `npm run dev` or `npm run build`. On the first run, the preparation script downloads the BirdNET+ v3 BNL model and labels from a fixed upstream revision and verifies their checksums. It caches the original files under .sites-runtime and copies the inference files to public/inference. The GitHub backup includes this preparation script, the package lock, sample and license notices. It excludes generated files, environment values and the ChatGPT hosting identifier.

The build uses Vite to produce client files in dist/client and a Worker in dist/server/index.js. Serve static assets before the Worker. The Worker needs Node compatibility enabled. The original Supabase migrations are included for reference. The ledger itself uses the browser's local storage. Changing the browser, clearing its storage or moving to a different domain starts a separate ledger.

## Identify a bird

Open Identify, then choose Try a sample birdcall. This runs a six-second recording through the same local classifier used for uploads and microphone input. The sample is labeled in the ledger. The first use downloads roughly 80 MB including the WebAssembly runtime. Audio stays on this device by default. A score is an estimated match. Check the recording before storing a sighting.

Twelve species have original artwork and field-guide data. A feather marks species without a plate. Example sighting charts belong to the original twelve entries. Additional entries use saved dates for the species. Source and attribution are in public/models/NOTICE.txt.

## Optional services

Only the owner can access the ChatGPT Site. Without VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, the optional legacy login page links to the local ledger. The original sign-in provider may require redirect configuration for a different origin. Existing browser collections, accounts and session data are separate from this code backup.

Keep any LOVABLE_API_KEY and EBIRD_API_KEY in the server's runtime secrets. If the Lovable key is configured, the Identify screen offers the original online identification and painting workflow as an explicit choice. That option sends the recording to the original AI service and can spend credits. eBird lookup is optional and uses the selected scientific name. Neither service is required to run the local classifier.
