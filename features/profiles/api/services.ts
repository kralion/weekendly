import type { Profile } from "./types";

export function toProfile(raw: unknown): Profile | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Partial<Profile>;
  if (!row.user_id || !row.username) return null;
  return {
    user_id: row.user_id,
    username: row.username,
    bio: row.bio ?? null,
    gender: row.gender ?? null,
    phone: row.phone ?? null,
    residency: row.residency ?? null,
    languages: row.languages ?? [],
    hobbies: row.hobbies ?? [],
    ig_username: row.ig_username ?? null,
    image_url: row.image_url ?? null,
    created_at: row.created_at ?? new Date().toISOString(),
  };
}
