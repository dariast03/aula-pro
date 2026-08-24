ALTER TABLE `course_category` ADD `parent_category_id` integer REFERENCES course_category(id);--> statement-breakpoint
DROP INDEX IF EXISTS `course_categories_scope_name_uq`;--> statement-breakpoint
CREATE UNIQUE INDEX `course_categories_scope_name_uq` ON `course_category` (`tenant_id`,`parent_category_id`,`name`);