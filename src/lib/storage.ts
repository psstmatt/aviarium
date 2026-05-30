import { supabase } from "@/integrations/supabase/client";

export function publicImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const { data } = supabase.storage.from("bird-images").getPublicUrl(path);
  return data.publicUrl;
}

export async function signedAudioUrl(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from("bird-audio").createSignedUrl(path, 3600);
  if (error) return null;
  return data.signedUrl;
}

export async function uploadAudio(userId: string, blob: Blob): Promise<string> {
  const ext = blob.type.includes("mp3") ? "mp3" : blob.type.includes("wav") ? "wav" : "webm";
  const path = `${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("bird-audio").upload(path, blob, { contentType: blob.type });
  if (error) throw new Error(error.message);
  return path;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const result = r.result as string;
      resolve(result.split(",")[1] ?? "");
    };
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
