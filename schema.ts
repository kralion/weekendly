import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const genderEnum = pgEnum("gender", ["Hombre", "Mujer", "Otro"]);
export const planStatusEnum = pgEnum("plan_status", [
  "activo",
  "cancelado",
  "completado",
]);
export const invitationStatusEnum = pgEnum("invitation_status", [
  "accepted",
  "rejected",
  "pending",
]);
export const invitationTypeEnum = pgEnum("invitation_type", [
  "request",
  "invite",
]);

export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey(),
  username: text("username").notNull(),
  bio: text("bio"),
  gender: genderEnum("gender"),
  phone: text("phone"),
  residency: text("residency"),
  languages: text("languages").array(),
  hobbies: text("hobbies").array(),
  igUsername: text("ig_username"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const plans = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  creatorId: text("creator_id"),
  categories: text("categories").array(),
  title: text("title"),
  description: text("description"),
  location: text("location"),
  date: text("date"),
  imageUrl: text("image_url"),
  maxParticipants: integer("max_participants"),
  status: planStatusEnum("status"),
  participants: text("participants").array(),
  isPrivate: boolean("is_private"),
  reports: integer("reports"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  planId: text("plan_id"),
  userId: text("user_id"),
  message: text("message"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invitations = pgTable("invitations", {
  id: serial("id").primaryKey(),
  planId: text("plan_id"),
  senderId: text("sender_id"),
  receiverId: text("receiver_id"),
  message: text("message"),
  status: invitationStatusEnum("status"),
  type: invitationTypeEnum("type"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type InsertProfile = typeof profiles.$inferInsert;
export type SelectProfile = typeof profiles.$inferSelect;

export type InsertPlan = typeof plans.$inferInsert;
export type SelectPlan = typeof plans.$inferSelect;

export type InsertComment = typeof comments.$inferInsert;
export type SelectComment = typeof comments.$inferSelect;

export type InsertInvitation = typeof invitations.$inferInsert;
export type SelectInvitation = typeof invitations.$inferSelect;
