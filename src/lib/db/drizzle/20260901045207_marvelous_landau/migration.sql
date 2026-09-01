-- Reset acordado: la estructura de notas pasa de course_id a module_id y no
-- hay backfill (fase de desarrollo). Se limpian las tablas de calificaciones.
DELETE FROM `grade`;
DELETE FROM `grade_item`;
DELETE FROM `grade_category`;
--> statement-breakpoint
CREATE TABLE `module` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`course_id` integer NOT NULL,
	`name` text NOT NULL,
	`order` integer DEFAULT 0 NOT NULL,
	`deleted_at` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_module_course_id_course_id_fk` FOREIGN KEY (`course_id`) REFERENCES `course`(`id`)
);
--> statement-breakpoint
ALTER TABLE `grade_category` ADD `module_id` integer NOT NULL REFERENCES module(id);--> statement-breakpoint
ALTER TABLE `grade_item` ADD `module_id` integer NOT NULL REFERENCES module(id);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_grade_category` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`module_id` integer NOT NULL,
	`parent_category_id` integer,
	`name` text NOT NULL,
	`max_score` integer NOT NULL,
	`aggregation_method` text NOT NULL,
	`order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_grade_category_module_id_module_id_fk` FOREIGN KEY (`module_id`) REFERENCES `module`(`id`),
	CONSTRAINT `fk_grade_category_parent_category_id_grade_category_id_fk` FOREIGN KEY (`parent_category_id`) REFERENCES `grade_category`(`id`)
);
--> statement-breakpoint
INSERT INTO `__new_grade_category`(`id`, `parent_category_id`, `name`, `max_score`, `aggregation_method`, `order`, `created_at`) SELECT `id`, `parent_category_id`, `name`, `max_score`, `aggregation_method`, `order`, `created_at` FROM `grade_category`;--> statement-breakpoint
DROP TABLE `grade_category`;--> statement-breakpoint
ALTER TABLE `__new_grade_category` RENAME TO `grade_category`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_grade_item` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`module_id` integer NOT NULL,
	`grade_category_id` integer NOT NULL,
	`name` text NOT NULL,
	`max_score` integer NOT NULL,
	`order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_grade_item_module_id_module_id_fk` FOREIGN KEY (`module_id`) REFERENCES `module`(`id`),
	CONSTRAINT `fk_grade_item_grade_category_id_grade_category_id_fk` FOREIGN KEY (`grade_category_id`) REFERENCES `grade_category`(`id`)
);
--> statement-breakpoint
INSERT INTO `__new_grade_item`(`id`, `grade_category_id`, `name`, `max_score`, `order`, `created_at`) SELECT `id`, `grade_category_id`, `name`, `max_score`, `order`, `created_at` FROM `grade_item`;--> statement-breakpoint
DROP TABLE `grade_item`;--> statement-breakpoint
ALTER TABLE `__new_grade_item` RENAME TO `grade_item`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
DROP INDEX IF EXISTS `grade_categories_course_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `grade_items_course_idx`;--> statement-breakpoint
CREATE INDEX `grade_categories_module_idx` ON `grade_category` (`module_id`);--> statement-breakpoint
CREATE INDEX `grade_categories_parent_idx` ON `grade_category` (`parent_category_id`);--> statement-breakpoint
CREATE INDEX `grade_items_module_idx` ON `grade_item` (`module_id`);--> statement-breakpoint
CREATE INDEX `grade_items_category_idx` ON `grade_item` (`grade_category_id`);--> statement-breakpoint
CREATE INDEX `modules_course_idx` ON `module` (`course_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `modules_course_name_uq` ON `module` (`course_id`,`name`);