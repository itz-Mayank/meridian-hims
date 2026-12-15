CREATE TABLE `admissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient` integer NOT NULL,
	`doctor` integer NOT NULL,
	`department` text NOT NULL,
	`bed` integer NOT NULL,
	`at` text NOT NULL,
	`reason` text NOT NULL,
	`status` text NOT NULL,
	FOREIGN KEY (`patient`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`doctor`) REFERENCES `doctors`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bed`) REFERENCES `beds`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bed_lock` ON `admissions` (`bed`) WHERE status='Admitted';--> statement-breakpoint
CREATE UNIQUE INDEX `patient_lock` ON `admissions` (`patient`) WHERE status='Admitted';--> statement-breakpoint
CREATE TABLE `beds` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ward` text NOT NULL,
	`room` text NOT NULL,
	`number` text NOT NULL,
	`state` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `beds_number_unique` ON `beds` (`number`);--> statement-breakpoint
CREATE TABLE `charges` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bill` integer NOT NULL,
	`category` text NOT NULL,
	`label` text NOT NULL,
	`rate` integer NOT NULL,
	`qty` integer NOT NULL,
	FOREIGN KEY (`bill`) REFERENCES `admissions`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "positive_line" CHECK(rate>0 AND qty>0)
);
--> statement-breakpoint
CREATE TABLE `consults` (
	`visit` integer PRIMARY KEY NOT NULL,
	`diagnosis` text NOT NULL,
	`notes` text NOT NULL,
	`symptoms` text NOT NULL,
	`advice` text NOT NULL,
	`prescription` text NOT NULL,
	FOREIGN KEY (`visit`) REFERENCES `visits`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `discharges` (
	`bill` integer PRIMARY KEY NOT NULL,
	`at` text NOT NULL,
	`diagnosis` text NOT NULL,
	`summary` text NOT NULL,
	`advice` text NOT NULL,
	`followup` text NOT NULL,
	FOREIGN KEY (`bill`) REFERENCES `admissions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `doctors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`department` text NOT NULL,
	`speciality` text NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `patients` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`age` integer NOT NULL,
	`gender` text NOT NULL,
	`phone` text NOT NULL,
	`address` text NOT NULL,
	`emergency` text NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bill` integer NOT NULL,
	`amount` integer NOT NULL,
	`mode` text NOT NULL,
	`reference` text NOT NULL,
	`at` text NOT NULL,
	FOREIGN KEY (`bill`) REFERENCES `admissions`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "positive_payment" CHECK(amount>0)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`hash` text PRIMARY KEY NOT NULL,
	`user` integer NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`user`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`role` text NOT NULL,
	`digest` text NOT NULL,
	`doctor` integer,
	FOREIGN KEY (`doctor`) REFERENCES `doctors`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `visits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient` integer NOT NULL,
	`doctor` integer NOT NULL,
	`department` text NOT NULL,
	`at` text NOT NULL,
	`reason` text NOT NULL,
	`status` text NOT NULL,
	FOREIGN KEY (`patient`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`doctor`) REFERENCES `doctors`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `doctor_slot` ON `visits` (`doctor`,`at`) WHERE status <> 'Cancelled';--> statement-breakpoint
CREATE UNIQUE INDEX `patient_slot` ON `visits` (`patient`,`at`) WHERE status <> 'Cancelled';