import { supabase } from "../supabase/client";

export const VOICE_TRACKS = [
  { key: "soprano", label: "Soprano" },
  { key: "alto", label: "Contralto" },
  { key: "tenor", label: "Tenor" },
  { key: "bajo", label: "Bajo" },
  { key: "mix", label: "Todos juntos" },
];

export function emptyAudioDraft() {
  return Object.fromEntries(
    VOICE_TRACKS.map((voice) => [voice.key, { link: "", file: null }])
  );
}

export async function uploadProgrammeFile(bucket, choirId, file) {
  const safe = String(file.name || "archivo").replace(/[^\w.-]+/g, "_");
  const path = `${choirId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function resolveMedia({ link, file, bucket, choirId }) {
  if (file) return uploadProgrammeFile(bucket, choirId, file);
  return String(link || "").trim();
}
