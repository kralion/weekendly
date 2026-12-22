import type { Database, Tables, TablesInsert, TablesUpdate } from "./public.types";

export type Plan = Tables<"plans">;
export type Profile = Tables<"profiles">;
export type Comment = Tables<"comments">;
export type Invitation = Tables<"invitations">;

export type NewPlan = TablesInsert<"plans">;
export type PlanUpdate = TablesUpdate<"plans">;
export type NewInvitation = TablesInsert<"invitations">;

export type PlanStatus = Database["public"]["Enums"]["plan_status"];
export type InvitationStatus = Database["public"]["Enums"]["invitation_status"];
export type InvitationType = Database["public"]["Enums"]["invitation_type"];
export type Gender = Database["public"]["Enums"]["gender"];

export interface PlanFilters {
  location?: string;
  categories?: string[];
  from?: string;
  to?: string;
}

