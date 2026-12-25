CREATE TABLE `complaint` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`document` text NOT NULL,
	`address` text NOT NULL,
	`phone` text NOT NULL,
	`email` text NOT NULL,
	`guardian` text NOT NULL,
	`item` text NOT NULL,
	`amount` real,
	`description` text NOT NULL,
	`detail` text NOT NULL,
	`demand` text NOT NULL,
	`response` text,
	`answered_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
-- Las solicitudes creadas con 0002 quedaron con fecha 0
UPDATE `request` SET `status_at` = `created_at` WHERE `status_at` < `created_at`;
