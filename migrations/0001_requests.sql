CREATE TABLE `request` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`whatsapp` text NOT NULL,
	`idea` text NOT NULL,
	`zone` text NOT NULL,
	`cover_up` integer NOT NULL,
	`cm` integer,
	`detail` text,
	`color` integer,
	`price_min` integer,
	`price_max` integer,
	`photo_key` text,
	`created_at` integer NOT NULL
);
