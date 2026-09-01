CREATE TABLE `grade_category` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`course_id` integer NOT NULL,
	`parent_category_id` integer,
	`name` text NOT NULL,
	`max_score` integer NOT NULL,
	`aggregation_method` text NOT NULL,
	`order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_grade_category_course_id_course_id_fk` FOREIGN KEY (`course_id`) REFERENCES `course`(`id`),
	CONSTRAINT `fk_grade_category_parent_category_id_grade_category_id_fk` FOREIGN KEY (`parent_category_id`) REFERENCES `grade_category`(`id`)
);
--> statement-breakpoint
CREATE TABLE `grade_item` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`course_id` integer NOT NULL,
	`grade_category_id` integer NOT NULL,
	`name` text NOT NULL,
	`max_score` integer NOT NULL,
	`order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_grade_item_course_id_course_id_fk` FOREIGN KEY (`course_id`) REFERENCES `course`(`id`),
	CONSTRAINT `fk_grade_item_grade_category_id_grade_category_id_fk` FOREIGN KEY (`grade_category_id`) REFERENCES `grade_category`(`id`)
);
--> statement-breakpoint
CREATE TABLE `grade` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`enrollment_id` integer NOT NULL,
	`grade_item_id` integer NOT NULL,
	`score` real NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_grade_enrollment_id_enrollment_id_fk` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollment`(`id`),
	CONSTRAINT `fk_grade_grade_item_id_grade_item_id_fk` FOREIGN KEY (`grade_item_id`) REFERENCES `grade_item`(`id`)
);
--> statement-breakpoint
CREATE INDEX `grade_categories_course_idx` ON `grade_category` (`course_id`);--> statement-breakpoint
CREATE INDEX `grade_categories_parent_idx` ON `grade_category` (`parent_category_id`);--> statement-breakpoint
CREATE INDEX `grade_items_course_idx` ON `grade_item` (`course_id`);--> statement-breakpoint
CREATE INDEX `grade_items_category_idx` ON `grade_item` (`grade_category_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `grades_enrollment_item_uq` ON `grade` (`enrollment_id`,`grade_item_id`);--> statement-breakpoint
CREATE INDEX `grades_enrollment_idx` ON `grade` (`enrollment_id`);--> statement-breakpoint
CREATE INDEX `grades_item_idx` ON `grade` (`grade_item_id`);