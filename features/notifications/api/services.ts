import { toProfile } from "@features/profiles/api/services";
import type { InvitationWithProfiles } from "./types";

export function toInvitation(raw: unknown): InvitationWithProfiles | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Partial<InvitationWithProfiles> & {
    id: number | string;
    plan_id: string;
    sender_id: string;
    receiver_id: string;
  };
  if (!row.id || !row.plan_id || !row.sender_id || !row.receiver_id) return null;
  return {
    id: Number(row.id),
    plan_id: row.plan_id,
    sender_id: row.sender_id,
    receiver_id: row.receiver_id,
    message: row.message ?? null,
    status: row.status ?? "pending",
    type: row.type ?? "request",
    created_at: row.created_at ?? new Date().toISOString(),
    sender: toProfile(row.sender),
    receiver: toProfile(row.receiver),
  };
}

export function toInvitations(raw: unknown): InvitationWithProfiles[] {
  return Array.isArray(raw)
    ? raw.map(toInvitation).filter((item): item is InvitationWithProfiles => item !== null)
    : [];
}
