import type { Candidate } from "./birds.functions";

let worker: Worker | undefined;
let idle: ReturnType<typeof setTimeout> | undefined;
function release() {
  worker?.terminate();
  worker = undefined;
}

export async function listenHere(audio: Blob, onProgress: (text: string) => void) {
  if (audio.size > 15_000_000) throw Error("Choose a recording under 15 MB.");
  const context = new OfflineAudioContext(1, 1, 32000);
  const decoded = await context.decodeAudioData(await audio.arrayBuffer()).catch(() => {
    throw Error("This browser couldn’t read the file. Try a WAV or MP3 recording.");
  });
  const pcm = new Float32Array(Math.min(decoded.length, 32000 * 60));
  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
    const samples = decoded.getChannelData(ch);
    for (let i = 0; i < pcm.length; i++) pcm[i] += samples[i] / decoded.numberOfChannels;
  }
  clearTimeout(idle);
  return new Promise<Candidate[]>((resolve, reject) => {
    const w = (worker ??= new Worker("/models/listen.mjs", { type: "module" }));
    const fail = (message: string) => {
      clearTimeout(timeout);
      release();
      reject(Error(message));
    };
    const timeout = setTimeout(
      () => fail("Loading took too long. Check your connection and retry."),
      180000,
    );
    w.onerror = () =>
      fail("BirdNET could not start on this device. Try a current browser with WebAssembly.");
    w.onmessage = ({ data }) => {
      if (data.error) return fail(data.error);
      if (data.progress) {
        onProgress(data.progress);
        return;
      }
      clearTimeout(timeout);
      idle = setTimeout(release, 60000);
      resolve(data.candidates);
    };
    w.postMessage(pcm, [pcm.buffer]);
  });
}
