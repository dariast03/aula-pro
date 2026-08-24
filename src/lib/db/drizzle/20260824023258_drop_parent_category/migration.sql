PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_course_category` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`tenant_id` integer NOT NULL,
	`name` text NOT NULL,
	`deleted_at` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_course_category_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`)
);
--> statement-breakpoint
INSERT INTO `__new_course_category`(`id`, `tenant_id`, `name`, `deleted_at`, `created_at`) SELECT `id`, `tenant_id`, `name`, `deleted_at`, `created_at` FROM `course_category`;--> statement-breakpoint
DROP TABLE `course_category`;--> statement-breakpoint
ALTER TABLE `__new_course_category` RENAME TO `course_category`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `course_categories_tenant_idx` ON `course_category` (`tenant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `course_categories_scope_name_uq` ON `course_category` (`tenant_id`,`name`);