CREATE TYPE "public"."gender" AS ENUM('Hombre', 'Mujer', 'Otro');--> statement-breakpoint
CREATE TYPE "public"."invitation_status" AS ENUM('accepted', 'rejected', 'pending');--> statement-breakpoint
CREATE TYPE "public"."invitation_type" AS ENUM('request', 'invite');--> statement-breakpoint
CREATE TYPE "public"."plan_status" AS ENUM('activo', 'cancelado', 'completado');--> statement-breakpoint
CREATE TABLE "comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"plan_id" text,
	"user_id" text,
	"message" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" serial PRIMARY KEY NOT NULL,
	"plan_id" text,
	"sender_id" text,
	"receiver_id" text,
	"message" text,
	"status" "invitation_status",
	"type" "invitation_type",
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_id" text,
	"categories" text[],
	"title" text,
	"description" text,
	"location" text,
	"date" text,
	"image_url" text,
	"max_participants" integer,
	"status" "plan_status",
	"participants" text[],
	"is_private" boolean,
	"reports" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"bio" text,
	"gender" "gender",
	"phone" text,
	"residency" text,
	"languages" text[],
	"hobbies" text[],
	"ig_username" text,
	"image_url" text,
	"created_at" timestamp DEFAULT now()
);
