import { toProfile } from "@features/profiles/api/services";
import type { CommentWithProfile, PlanView } from "./types";

export function toPlan(raw: unknown): PlanView | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Partial<PlanView> & { id?: string; creator_id?: string; title?: string };
  if (!row.id || !row.creator_id || !row.title) return null;
  return {
    id: row.id,
    creator_id: row.creator_id,
    title: row.title,
    description: row.description ?? null,
    categories: Array.isArray(row.categories) ? row.categories : [],
    location: row.location ?? null,
    date: row.date ?? null,
    image_url: row.image_url ?? null,
    max_participants: row.max_participants ?? 2,
    participants: Array.isArray(row.participants) ? row.participants : [],
    is_private: row.is_private ?? false,
    status: row.status ?? "activo",
    reports: row.reports ?? 0,
    created_at: row.created_at ?? new Date().toISOString(),
    updated_at: row.updated_at ?? null,
    profiles: toProfile(row.profiles),
  };
}

export function toPlans(raw: unknown): PlanView[] {
  return Array.isArray(raw)
    ? raw.map(toPlan).filter((plan): plan is PlanView => plan !== null)
    : [];
}

export function toComment(raw: unknown): CommentWithProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Partial<CommentWithProfile> & {
    id?: number | string;
    plan_id?: string;
    user_id?: string;
    message?: string;
  };
  if (!row.id || !row.plan_id || !row.user_id || !row.message) return null;
  return {
    id: Number(row.id),
    plan_id: row.plan_id,
    user_id: row.user_id,
    message: row.message,
    created_at: row.created_at ?? new Date().toISOString(),
    profiles: toProfile(row.profiles),
  };
}

export function toComments(raw: unknown): CommentWithProfile[] {
  return Array.isArray(raw)
    ? raw.map(toComment).filter((comment): comment is CommentWithProfile => comment !== null)
    : [];
}
