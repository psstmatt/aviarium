import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, existsSync, writeFileSync, copyFileSync } from "node:fs";

const upstream =
  "birdnet-team/birdnet-live-app/c61c2ba5036d73f102cca9b54557184aee7dedab/assets/models/BirdNET%2B_V3.0_Global_10K_FP16_BNL";
const raw = "https://raw.githubusercontent.com/" + upstream;
const large = "https://media.githubusercontent.com/media/" + upstream;
const directory = "public/inference/";
const cache = ".sites-runtime/model-cache/";
mkdirSync(cache, { recursive: true });
mkdirSync(directory, { recursive: true });
const digest = (data) => createHash("sha256").update(data).digest("hex");
async function asset(filename, url, hash) {
  const path = cache + filename;
  if (existsSync(path)) {
    const value = readFileSync(path);
    if (digest(value) === hash) return value;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(filename + " download failed, HTTP " + response.status);
  const value = Buffer.from(await response.arrayBuffer());
  if (digest(value) !== hash) throw new Error("Checksum mismatch for " + filename);
  writeFileSync(path, value);
  return value;
}
const sha = "fa5611f56f8f84c0f36d6a40aed1e21e3abcf67340779dca084f4cccab8d1231";
const [model, labels, scores] = await Promise.all([
  asset("bird.onnx", large + ".onnx", sha),
  asset(
    "labels.csv",
    raw + "_Labels.csv",
    "755942fd8c919ed532b88604a01e402e61ecb951e12e5371f963b4793c22646d",
  ),
  asset(
    "scores.json",
    raw + "_ScoreBlacklist.json",
    "015e4b70aac84519a4173b78e6485527e0d6d676e3346153cf81a5b1893ef3d6",
  ),
]);
const sizes = [];
const chunk = 8 * 1024 * 1024;
for (let offset = 0; offset < model.length; offset += chunk) {
  const piece = model.subarray(offset, offset + chunk);
  writeFileSync(directory + sha.slice(0, 10) + "-" + sizes.length + ".bin", piece);
  sizes.push(piece.length);
}
const multipliers = JSON.parse(scores.toString());
const table = labels
  .toString()
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((row, i) => {
    const [id, , sci, common, group] = row.split(";");
    if (Number(id) !== i) throw new Error("Unexpected order in species list");
    return group === "Aves" ? [sci, common, multipliers[common] ?? 1] : null;
  });
writeFileSync(directory + "species.json", JSON.stringify({ sha, sizes, table }));
for (const file of [
  "ort.wasm.min.mjs",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
]) {
  copyFileSync("node_modules/onnxruntime-web/dist/" + file, directory + file);
}
