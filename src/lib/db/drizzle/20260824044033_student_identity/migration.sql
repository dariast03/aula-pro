ALTER TABLE `student` ADD `document_number` text;--> statement-breakpoint
ALTER TABLE `student` ADD `rude` text;--> statement-breakpoint
ALTER TABLE `student` ADD `deleted_at` text;--> statement-breakpoint
DROP INDEX IF EXISTS `students_tenant_national_id_uq`;--> statement-breakpoint
CREATE UNIQUE INDEX `students_tenant_document_uq` ON `student` (`tenant_id`,`document_number`);--> statement-breakpoint
ALTER TABLE `student` DROP COLUMN `national_id`;