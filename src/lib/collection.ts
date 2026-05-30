// Local-only demo collection. No auth, no backend. Stored in localStorage.

export type CollectedBird = {
  id: string;
  common_name: string;
  scientific_name: string;
  species_code?: string | null;
  family?: string | null;
  confidence?: number | null;
  alternates?: Array<{ common_name: string; scientific_name: string; confidence: number }>;
  ebird_data?: any;
  audio_data_url?: string | null;
  image_data_url?: string | null;
  notes?: string;
  captured_at: string; // ISO
  reasoning?: string;
};

const KEY = "aviarium.collection.v1";
const SEED_KEY = "aviarium.seeded.v1";

function read(): CollectedBird[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CollectedBird[]) : [];
  } catch {
    return [];
  }
}

function write(birds: CollectedBird[]) {
  localStorage.setItem(KEY, JSON.stringify(birds));
  window.dispatchEvent(new Event("aviarium:collection-changed"));
}

export function getAllBirds(): CollectedBird[] {
  return read().sort((a, b) => (a.captured_at < b.captured_at ? 1 : -1));
}

export function getBirdById(id: string): CollectedBird | null {
  return read().find((b) => b.id === id) ?? null;
}

export function addBird(bird: Omit<CollectedBird, "id" | "captured_at"> & { id?: string; captured_at?: string }): CollectedBird {
  const all = read();
  const next: CollectedBird = {
    ...bird,
    id: bird.id ?? crypto.randomUUID(),
    captured_at: bird.captured_at ?? new Date().toISOString(),
  };
  all.push(next);
  write(all);
  return next;
}

export function updateBird(id: string, patch: Partial<CollectedBird>) {
  const all = read();
  const i = all.findIndex((b) => b.id === id);
  if (i === -1) return;
  all[i] = { ...all[i], ...patch };
  write(all);
}

export function removeBird(id: string) {
  write(read().filter((b) => b.id !== id));
}

const DEMO_BIRDS: CollectedBird[] = [
  {
    id: "demo-american-robin",
    common_name: "American Robin",
    scientific_name: "Turdus migratorius",
    family: "Turdidae (Thrushes)",
    confidence: 0.92,
    captured_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
    notes: "Heard at first light on the back lawn. A bright cheerily-cheer-up.",
    ebird_data: { order: "Passeriformes", familyComName: "Thrushes", familySciName: "Turdidae", speciesCode: "amerob" },
  },
  {
    id: "demo-northern-cardinal",
    common_name: "Northern Cardinal",
    scientific_name: "Cardinalis cardinalis",
    family: "Cardinalidae",
    confidence: 0.97,
    captured_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    notes: "A red gentleman in the hedgerow. Whistling birdy-birdy-birdy.",
    ebird_data: { order: "Passeriformes", familyComName: "Cardinals and Allies", familySciName: "Cardinalidae", speciesCode: "norcar" },
  },
  {
    id: "demo-black-capped-chickadee",
    common_name: "Black-capped Chickadee",
    scientific_name: "Poecile atricapillus",
    family: "Paridae (Tits and Chickadees)",
    confidence: 0.88,
    captured_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    notes: "Always announces itself by name.",
    ebird_data: { order: "Passeriformes", familyComName: "Tits, Chickadees, and Titmice", familySciName: "Paridae", speciesCode: "bkcchi" },
  },
];

export function seedDemoIfEmpty() {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(SEED_KEY)) return;
  const existing = read();
  if (existing.length === 0) {
    write([...DEMO_BIRDS]);
  }
  localStorage.setItem(SEED_KEY, "1");
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return blobToDataUrl(blob).then((u) => u.split(",")[1] ?? "");
}
