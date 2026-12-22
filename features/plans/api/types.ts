import type {
  Comment,
  NewPlan,
  Plan,
  PlanFilters,
  PlanStatus,
  PlanUpdate,
  Profile,
} from "~/types";

export type { Comment, NewPlan, Plan, PlanFilters, PlanStatus, PlanUpdate, Profile };

export interface PlanWithProfile extends Plan {
  profiles: Profile | null;
}

export interface PlanView extends PlanWithProfile {
  categories: string[];
  participants: string[];
  reports: number;
}

export interface CommentWithProfile extends Comment {
  profiles: Profile | null;
}

export const CATEGORIES = [
  { id: "1", name: "Música" },
  { id: "2", name: "Arte" },
  { id: "3", name: "Deportes" },
  { id: "4", name: "Cine" },
  { id: "5", name: "Teatro" },
  { id: "6", name: "Lectura" },
  { id: "7", name: "Ocio" },
  { id: "8", name: "Eventos" },
] as const;

export const SEARCH_CATEGORIES = [
  "Música",
  "Arte",
  "Deportes",
  "Fotografía",
  "Gastronomía",
  "Viajes",
  "Cine",
  "Teatro",
  "Danza",
  "Literatura",
];
