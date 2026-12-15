// Local-only demo collection. No auth, no backend. Stored in localStorage.
import americanRobin from "@/assets/birds/american-robin.png";
import northernCardinal from "@/assets/birds/northern-cardinal.png";
import blueJay from "@/assets/birds/blue-jay.png";
import barnOwl from "@/assets/birds/barn-owl.png";
import greatHornedOwl from "@/assets/birds/great-horned-owl.png";
import cedarWaxwing from "@/assets/birds/cedar-waxwing.png";
import americanGoldfinch from "@/assets/birds/american-goldfinch.png";
import redTailedHawk from "@/assets/birds/red-tailed-hawk.png";
import greatBlueHeron from "@/assets/birds/great-blue-heron.png";
import rubyThroatedHummingbird from "@/assets/birds/ruby-throated-hummingbird.png";
import houseWren from "@/assets/birds/house-wren.png";
import blackCappedChickadee from "@/assets/birds/black-capped-chickadee.png";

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
  example?: boolean;
  captured_at: string; // ISO
  reasoning?: string;
  /** Size hint for the collage layout: small | medium | large */
  size_hint?: "small" | "medium" | "large";
  /** Persisted collage position (percent of container width/height) */
  position?: { xPct: number; yPct: number };
};


const KEY = "aviarium.collection.v2";
const SEED_KEY = "aviarium.seeded.v2";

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

const day = (n: number) => new Date(Date.now() - 1000 * 60 * 60 * 24 * n).toISOString();

const DEMO_BIRDS: CollectedBird[] = [
  { id: "demo-american-robin", common_name: "American Robin", scientific_name: "Turdus migratorius", family: "Turdidae", confidence: 0.92, captured_at: day(6), image_data_url: americanRobin, size_hint: "medium", ebird_data: { order: "Passeriformes", familyComName: "Thrushes", speciesCode: "amerob" }, notes: "Heard at first light on the back lawn. A bright cheerily-cheer-up." },
  { id: "demo-northern-cardinal", common_name: "Northern Cardinal", scientific_name: "Cardinalis cardinalis", family: "Cardinalidae", confidence: 0.97, captured_at: day(5), image_data_url: northernCardinal, size_hint: "medium", ebird_data: { order: "Passeriformes", familyComName: "Cardinals and Allies", speciesCode: "norcar" }, notes: "A red gentleman in the hedgerow." },
  { id: "demo-blue-jay", common_name: "Blue Jay", scientific_name: "Cyanocitta cristata", family: "Corvidae", confidence: 0.94, captured_at: day(4.5), image_data_url: blueJay, size_hint: "medium", ebird_data: { order: "Passeriformes", familyComName: "Crows, Jays, and Magpies", speciesCode: "blujay" } },
  { id: "demo-barn-owl", common_name: "Barn Owl", scientific_name: "Tyto alba", family: "Tytonidae", confidence: 0.89, captured_at: day(4), image_data_url: barnOwl, size_hint: "large", ebird_data: { order: "Strigiformes", familyComName: "Barn-Owls", speciesCode: "brnowl" } },
  { id: "demo-great-horned-owl", common_name: "Great Horned Owl", scientific_name: "Bubo virginianus", family: "Strigidae", confidence: 0.91, captured_at: day(3.5), image_data_url: greatHornedOwl, size_hint: "large", ebird_data: { order: "Strigiformes", familyComName: "Owls", speciesCode: "grhowl" } },
  { id: "demo-cedar-waxwing", common_name: "Cedar Waxwing", scientific_name: "Bombycilla cedrorum", family: "Bombycillidae", confidence: 0.86, captured_at: day(3), image_data_url: cedarWaxwing, size_hint: "small", ebird_data: { order: "Passeriformes", familyComName: "Waxwings", speciesCode: "cedwax" } },
  { id: "demo-american-goldfinch", common_name: "American Goldfinch", scientific_name: "Spinus tristis", family: "Fringillidae", confidence: 0.93, captured_at: day(2.5), image_data_url: americanGoldfinch, size_hint: "small", ebird_data: { order: "Passeriformes", familyComName: "Finches", speciesCode: "amegfi" } },
  { id: "demo-red-tailed-hawk", common_name: "Red-tailed Hawk", scientific_name: "Buteo jamaicensis", family: "Accipitridae", confidence: 0.88, captured_at: day(2), image_data_url: redTailedHawk, size_hint: "large", ebird_data: { order: "Accipitriformes", familyComName: "Hawks, Eagles, and Kites", speciesCode: "rethaw" } },
  { id: "demo-great-blue-heron", common_name: "Great Blue Heron", scientific_name: "Ardea herodias", family: "Ardeidae", confidence: 0.95, captured_at: day(1.5), image_data_url: greatBlueHeron, size_hint: "large", ebird_data: { order: "Pelecaniformes", familyComName: "Herons, Egrets, and Bitterns", speciesCode: "grbher3" } },
  { id: "demo-ruby-throated-hummingbird", common_name: "Ruby-throated Hummingbird", scientific_name: "Archilochus colubris", family: "Trochilidae", confidence: 0.90, captured_at: day(1), image_data_url: rubyThroatedHummingbird, size_hint: "small", ebird_data: { order: "Caprimulgiformes", familyComName: "Hummingbirds", speciesCode: "rthhum" } },
  { id: "demo-house-wren", common_name: "House Wren", scientific_name: "Troglodytes aedon", family: "Troglodytidae", confidence: 0.84, captured_at: day(0.6), image_data_url: houseWren, size_hint: "small", ebird_data: { order: "Passeriformes", familyComName: "Wrens", speciesCode: "houwre" } },
  { id: "demo-black-capped-chickadee", common_name: "Black-capped Chickadee", scientific_name: "Poecile atricapillus", family: "Paridae", confidence: 0.88, captured_at: day(0.3), image_data_url: blackCappedChickadee, size_hint: "small", ebird_data: { order: "Passeriformes", familyComName: "Tits, Chickadees, and Titmice", speciesCode: "bkcchi" }, notes: "Always announces itself by name." },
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

export function illustratedSpecies(scientificName: string) {
  return DEMO_BIRDS.find(b => b.scientific_name.toLowerCase() === scientificName.toLowerCase());
}
