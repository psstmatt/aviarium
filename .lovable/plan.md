# Clean up the post-identification view

## Issues
- After a bird is identified, the recording UI (waveform, "Record again", "or upload an audio file") still sits at the top — visual clutter.
- The portrait PNG has a white background that shows as a hard white rectangle on the parchment.
- The portrait + identification text stack vertically because the 2-column grid only kicks in at `lg`, and even there the image is far too large for the text beside it.
- The "Want to see what you've gathered? Your collection awaits." line at the bottom is now redundant — "Add to collection" already lives in the results.

## Changes (single file: `src/routes/identify.tsx`, plus one tiny tweak to `src/styles.css`)

1. **Hide the recording panel once results are showing.** Wrap the ornate-frame recording section in `{!candidates && (...)}` so the moment a bird appears, the waveform/buttons collapse away. Status text ("Listening to the song…", "Painting the portrait…") still renders, but only when `busy`.

2. **Make the white portrait background disappear.** Add `mix-blend-mode: multiply` to `.bird-portrait` in `src/styles.css`. White pixels drop straight through to the parchment, no manual cutouts needed. Verified safe — the same class is used on home, collection, and bird-detail, where it will only improve things.

3. **Tighter results layout.** Replace the current `grid lg:grid-cols-[1fr_1.2fr]` with a `md:grid-cols-[280px_1fr]` (portrait fixed at ~260–280px on the left, text fills the right). On mobile it still stacks. Portrait wrapper drops `min-h-[280px]` and uses `max-w-[260px]` so it stops dominating.

4. **Remove the bottom "Your collection awaits" line.** "Add to collection" + "Discard" already give the user their next step.

## Out of scope
- Changing how portraits are generated (still white-bg PNGs; blend mode handles it).
- Touching home, collection, or bird-detail layouts.
- Recording flow itself — only its visibility after success.
