ALTER TABLE "users" ADD COLUMN "audio_muted_by_host" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "video_muted_by_host" boolean DEFAULT false NOT NULL;