import { useEffect, useRef, useState } from "react";

type RecorderState = "idle" | "recording" | "stopped";

export function useRecorder(maxSeconds = 15) {
  const [state, setState] = useState<RecorderState>("idle");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);

  const cleanup = () => {
    mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (tickRef.current) window.clearInterval(tickRef.current);
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  };

  useEffect(() => () => cleanup(), []);

  const start = async () => {
    setBlob(null);
    setElapsed(0);
    chunksRef.current = [];
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    mediaRecorderRef.current = mr;
    mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
    mr.onstop = () => {
      const b = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
      setBlob(b);
      setState("stopped");
      cleanup();
    };
    mr.start();

    // Visual level
    const ac = new AudioContext();
    audioCtxRef.current = ac;
    const src = ac.createMediaStreamSource(stream);
    const analyser = ac.createAnalyser();
    analyser.fftSize = 512;
    src.connect(analyser);
    const arr = new Uint8Array(analyser.frequencyBinCount);
    const loop = () => {
      analyser.getByteTimeDomainData(arr);
      let sum = 0;
      for (let i = 0; i < arr.length; i++) {
        const v = (arr[i] - 128) / 128;
        sum += v * v;
      }
      setLevel(Math.min(1, Math.sqrt(sum / arr.length) * 2.5));
      animRef.current = requestAnimationFrame(loop);
    };
    loop();

    const startedAt = Date.now();
    tickRef.current = window.setInterval(() => {
      const sec = (Date.now() - startedAt) / 1000;
      setElapsed(sec);
      if (sec >= maxSeconds) stop();
    }, 100);

    setState("recording");
  };

  const stop = () => {
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
  };

  const reset = () => {
    setBlob(null);
    setElapsed(0);
    setLevel(0);
    setState("idle");
  };

  return { state, blob, elapsed, level, start, stop, reset };
}
