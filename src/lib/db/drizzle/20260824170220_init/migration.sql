CREATE TABLE `app_settings` (
	`key` text PRIMARY KEY,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `attendance_record` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`enrollment_id` integer NOT NULL,
	`date` text NOT NULL,
	`attendance_status_id` integer NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_attendance_record_enrollment_id_enrollment_id_fk` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollment`(`id`),
	CONSTRAINT `fk_attendance_record_attendance_status_id_attendance_status_id_fk` FOREIGN KEY (`attendance_status_id`) REFERENCES `attendance_status`(`id`)
);
--> statement-breakpoint
CREATE TABLE `attendance_status` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`tenant_id` integer NOT NULL,
	`name` text NOT NULL,
	`short_name` text,
	`color` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_attendance_status_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`)
);
--> statement-breakpoint
CREATE TABLE `course_category` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`tenant_id` integer NOT NULL,
	`parent_category_id` integer,
	`name` text NOT NULL,
	`color` text,
	`deleted_at` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_course_category_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`),
	CONSTRAINT `fk_course_category_parent_category_id_course_category_id_fk` FOREIGN KEY (`parent_category_id`) REFERENCES `course_category`(`id`)
);
--> statement-breakpoint
CREATE TABLE `course` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`tenant_id` integer NOT NULL,
	`course_category_id` integer,
	`period_id` integer NOT NULL,
	`name` text NOT NULL,
	`deleted_at` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_course_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`),
	CONSTRAINT `fk_course_course_category_id_course_category_id_fk` FOREIGN KEY (`course_category_id`) REFERENCES `course_category`(`id`),
	CONSTRAINT `fk_course_period_id_period_id_fk` FOREIGN KEY (`period_id`) REFERENCES `period`(`id`)
);
--> statement-breakpoint
CREATE TABLE `enrollment_status` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`tenant_id` integer NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_enrollment_status_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`)
);
--> statement-breakpoint
CREATE TABLE `enrollment` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`student_id` integer NOT NULL,
	`course_id` integer NOT NULL,
	`enrollment_status_id` integer NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_enrollment_student_id_student_id_fk` FOREIGN KEY (`student_id`) REFERENCES `student`(`id`),
	CONSTRAINT `fk_enrollment_course_id_course_id_fk` FOREIGN KEY (`course_id`) REFERENCES `course`(`id`),
	CONSTRAINT `fk_enrollment_enrollment_status_id_enrollment_status_id_fk` FOREIGN KEY (`enrollment_status_id`) REFERENCES `enrollment_status`(`id`)
);
--> statement-breakpoint
CREATE TABLE `membership` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`user_id` integer NOT NULL,
	`tenant_id` integer NOT NULL,
	`role` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_membership_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`),
	CONSTRAINT `fk_membership_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`)
);
--> statement-breakpoint
CREATE TABLE `period` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`tenant_id` integer NOT NULL,
	`name` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_period_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`)
);
--> statement-breakpoint
CREATE TABLE `student` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`tenant_id` integer NOT NULL,
	`document_number` text,
	`rude` text,
	`first_name` text NOT NULL,
	`last_name` text NOT NULL,
	`sex` text,
	`deleted_at` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_student_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`)
);
--> statement-breakpoint
CREATE TABLE `tenant_profile` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`tenant_id` integer NOT NULL,
	`legal_name` text,
	`logo_url` text,
	`address` text,
	`default_director_name` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	CONSTRAINT `fk_tenant_profile_tenant_id_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenant`(`id`)
);
--> statement-breakpoint
CREATE TABLE `tenant` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `todos` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL,
	`completed` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL,
	`email` text,
	`password_hash` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attendance_records_enrollment_date_uq` ON `attendance_record` (`enrollment_id`,`date`);--> statement-breakpoint
CREATE INDEX `attendance_records_enrollment_idx` ON `attendance_record` (`enrollment_id`);--> statement-breakpoint
CREATE INDEX `attendance_statuses_tenant_idx` ON `attendance_status` (`tenant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `attendance_statuses_tenant_name_uq` ON `attendance_status` (`tenant_id`,`name`);--> statement-breakpoint
CREATE INDEX `course_categories_tenant_idx` ON `course_category` (`tenant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `course_categories_scope_name_uq` ON `course_category` (`tenant_id`,`parent_category_id`,`name`);--> statement-breakpoint
CREATE INDEX `courses_tenant_idx` ON `course` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `courses_period_idx` ON `course` (`period_id`);--> statement-breakpoint
CREATE INDEX `courses_category_idx` ON `course` (`course_category_id`);--> statement-breakpoint
CREATE INDEX `enrollment_statuses_tenant_idx` ON `enrollment_status` (`tenant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_statuses_tenant_name_uq` ON `enrollment_status` (`tenant_id`,`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `enrollments_student_course_uq` ON `enrollment` (`student_id`,`course_id`);--> statement-breakpoint
CREATE INDEX `enrollments_course_idx` ON `enrollment` (`course_id`);--> statement-breakpoint
CREATE INDEX `enrollments_student_idx` ON `enrollment` (`student_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `memberships_user_tenant_uq` ON `membership` (`user_id`,`tenant_id`);--> statement-breakpoint
CREATE INDEX `periods_tenant_idx` ON `period` (`tenant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `periods_tenant_name_uq` ON `period` (`tenant_id`,`name`);--> statement-breakpoint
CREATE INDEX `students_tenant_idx` ON `student` (`tenant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `students_tenant_document_uq` ON `student` (`tenant_id`,`document_number`);