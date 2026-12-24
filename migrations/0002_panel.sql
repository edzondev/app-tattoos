CREATE TABLE `booking` (
	`starts_at` integer PRIMARY KEY NOT NULL,
	`request_id` integer,
	`label` text,
	FOREIGN KEY (`request_id`) REFERENCES `request`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `booking_requestId_unique` ON `booking` (`request_id`);--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`data` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `work` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`photo_key` text NOT NULL,
	`zone` text NOT NULL,
	`cm` integer NOT NULL,
	`detail` text NOT NULL,
	`price` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `request` ADD `work_id` integer REFERENCES work(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `request` ADD `status` text DEFAULT 'new' NOT NULL;--> statement-breakpoint
ALTER TABLE `request` ADD `status_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `request` ADD `price` integer;--> statement-breakpoint
ALTER TABLE `request` ADD `deposit` integer;--> statement-breakpoint
ALTER TABLE `request` ADD `offered_dates` text;--> statement-breakpoint
ALTER TABLE `request` ADD `expires_at` integer;--> statement-breakpoint
ALTER TABLE `request` ADD `deposit_missing` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `request` SET `status_at` = `created_at`;
