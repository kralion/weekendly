import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { uploadImage } from "~/lib/api";
import { client } from "~/lib/neon";
import { toProfile } from "./services";
import type { Profile, ProfileUpdate } from "./types";

export const profileKeys = {
  all: ["profiles"] as const,
  detail: (userId: string) => [...profileKeys.all, "detail", userId] as const,
};

export const profileQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: profileKeys.detail(userId),
    queryFn: async () => {
      const { data, error } = await client
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return toProfile(data);
    },
  });

export function useProfile(userId: string | undefined) {
  return useQuery({
    ...profileQueryOptions(userId ?? ""),
    enabled: !!userId,
  });
}

function normalizeUsername(raw: string) {
  const cleaned = raw.trim().replace(/\s+/g, "_").toLowerCase();
  return cleaned.length > 0 ? cleaned : "usuario";
}

export function useEnsureProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, username }: { userId: string; username: string }) => {
      const existing = toProfile(
        (
          await client
            .from("profiles")
            .select("*")
            .eq("user_id", userId)
            .maybeSingle()
        ).data
      );
      if (existing) return existing;

      const base = normalizeUsername(username);
      const first = await client
        .from("profiles")
        .insert({ user_id: userId, username: base })
        .select("*")
        .single();
      if (!first.error) return toProfile(first.data);

      const suffix = Math.random().toString(36).slice(2, 6);
      const retry = await client
        .from("profiles")
        .insert({ user_id: userId, username: `${base}_${suffix}` })
        .select("*")
        .single();
      if (retry.error) throw retry.error;
      return toProfile(retry.data);
    },
    onSuccess: (profile) => {
      if (profile) qc.setQueryData(profileKeys.detail(profile.user_id), profile);
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, patch }: { userId: string; patch: ProfileUpdate }) => {
      const { data, error } = await client
        .from("profiles")
        .update(patch)
        .eq("user_id", userId)
        .select("*")
        .single();
      if (error) throw error;
      return toProfile(data);
    },
    onSuccess: (profile) => {
      if (profile) qc.setQueryData(profileKeys.detail(profile.user_id), profile);
    },
  });
}

export function useUploadProfileImage() {
  return useMutation({
    mutationFn: async (file: File) => {
      if (file.size > 8 * 1024 * 1024) throw new Error("La imagen no puede superar 8 MB");
      return uploadImage(file, "profiles");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "No se pudo subir la imagen"),
  });
}

export type { Profile };
