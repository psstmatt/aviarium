
# Frequency-weighted "Heard recently" cluster

Scope: `src/routes/index.tsx` only. No backend or data-model changes.

## Behavior

- Replace the current "5 most recent" strip with a frequency-weighted cluster of birds.
- Count occurrences of each species (by `species_code` if present, else `scientific_name`) across the whole collection.
- Show up to ~8 unique species, ranked by count desc, then by most-recent sighting as tiebreak.
- Size each portrait proportional to its count: map min→max count to a width range (e.g. 56px → 128px). If all counts are equal, everyone renders at the mid size.
- Group them together: render as a single tight, centered flex cluster (no gaps between items, slight negative margin overlap, `items-end` baseline) instead of an evenly-spaced row. Most frequent bird sits in the middle, others fan out alternately to the left/right so the visual weight is centered.
- Hover: gentle lift + tooltip with `common_name` and `× N` count. Whole cluster remains a single `<Link to="/collection">`.

## Technical notes

- Pure derived data via `useMemo` over `birds` from `useCollection()`.
- Sizing: `width = lerp(56, 128, (count - min) / (max - min || 1))`, rounded to nearest 4px.
- Centered fan ordering: sort by count desc, then place index 0 in the middle of an array, alternating right/left for subsequent items so the heaviest bird is centered.
- Overlap: wrap each portrait in a span with `margin-inline: -8px` and `z-index` proportional to count so bigger birds sit on top.
- Keep existing `.bird-portrait` styling and the "View the whole collection →" link below.

## Out of scope

- Changing the collection page collage.
- Persisting any new layout state.
- Adjusting how birds are added or counted server-side.
