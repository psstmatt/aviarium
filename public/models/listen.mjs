// Only the verified model and its runtime are downloaded. Sound stays on this device.
import { env, InferenceSession, Tensor } from "/inference/ort.wasm.min.mjs";
env.wasm.wasmPaths = new URL("/inference/", self.location.href).href;
env.wasm.numThreads = 1;
env.wasm.proxy = false;
env.logLevel = "error";

let model;
async function checked(path) {
  const response = await fetch("/inference/" + path, { cache: "force-cache" });
  if (!response.ok)
    throw Error("Could not load the sound model. Try again with a network connection.");
  return response;
}
async function load() {
  const { sha, sizes, table } = await (await checked("species.json")).json();
  const bytes = new Uint8Array(sizes.reduce((a, b) => a + b, 0));
  let next = 0,
    loaded = 0;
  async function parts() {
    while (next < sizes.length) {
      const i = next++;
      const response = await checked(sha.slice(0, 10) + "-" + i + ".bin");
      const chunk = new Uint8Array(await response.arrayBuffer());
      if (chunk.length !== sizes[i])
        throw Error("Incomplete sound model. Check your connection and try again.");
      bytes.set(
        chunk,
        sizes.slice(0, i).reduce((a, b) => a + b, 0),
      );
      loaded += chunk.length;
      self.postMessage({
        progress: "Loading BirdNET · " + Math.round((100 * loaded) / bytes.length) + "%",
      });
    }
  }
  await Promise.all([parts(), parts(), parts()]);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if (Array.from(hash, (n) => n.toString(16).padStart(2, "0")).join("") !== sha)
    throw Error("The bird model could not be verified.");
  self.postMessage({ progress: "Preparing the sound model…" });
  const session = await InferenceSession.create(bytes, { executionProviders: ["wasm"] });
  return { session, table };
}
self.onmessage = async ({ data: pcm }) => {
  try {
    if (!(pcm instanceof Float32Array) || !pcm.length) throw Error("The recording is empty.");
    const frame = 3 * 32000;
    let peak = 0;
    for (const sample of pcm) peak = Math.max(peak, Math.abs(sample));
    if (peak < 0.0001) return self.postMessage({ candidates: [] });
    const { session, table } = await (model ??= load());
    const scored = new Map();
    const count = Math.ceil(pcm.length / frame);
    for (let i = 0; i < count; i++) {
      self.postMessage({ progress: "Listening · " + (i + 1) + " of " + count });
      const start = Math.max(0, Math.min(i * frame, pcm.length - frame));
      const audio = new Float32Array(frame);
      audio.set(pcm.subarray(start, start + frame));
      const input = new Tensor("float32", audio, [1, frame]);
      const { predictions } = await session.run({ input }, ["predictions"]);
      const values = predictions.data;
      for (let j = 0; j < values.length; j++) {
        const entry = table[j];
        if (!entry) continue;
        const [scientific_name, common_name, weight] = entry;
        const confidence = weight * values[j];
        if (confidence >= 0.35 && confidence > (scored.get(j)?.confidence || 0)) {
          scored.set(j, {
            scientific_name,
            common_name,
            confidence,
            reasoning:
              "Strongest match near " +
              (start / 32000).toFixed(1) +
              " s. BirdNET estimates how closely this call matches a species. Check the recording before saving.",
          });
        }
      }
      predictions.dispose();
      input.dispose();
    }
    self.postMessage({
      candidates: Array.from(scored.values())
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3),
    });
  } catch (e) {
    model = undefined;
    self.postMessage({ error: e.message || "Could not analyze the recording." });
  }
};
