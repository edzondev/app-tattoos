-- El precio de un trabajo pasa a ser opcional. A mano y sin recrear la tabla: al borrarla,
-- las solicitudes perderían el trabajo que eligieron (`on delete set null`)
ALTER TABLE `work` ADD `optional_price` integer;--> statement-breakpoint
UPDATE `work` SET `optional_price` = `price`;--> statement-breakpoint
ALTER TABLE `work` DROP COLUMN `price`;--> statement-breakpoint
ALTER TABLE `work` RENAME COLUMN `optional_price` TO `price`;
