PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_sketch` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`request_id` integer,
	`photo_key` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `request`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_sketch`("id", "request_id", "photo_key", "created_at") SELECT "id", "request_id", "photo_key", "created_at" FROM `sketch`;--> statement-breakpoint
DROP TABLE `sketch`;--> statement-breakpoint
ALTER TABLE `__new_sketch` RENAME TO `sketch`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `sketch_request_idx` ON `sketch` (`request_id`);