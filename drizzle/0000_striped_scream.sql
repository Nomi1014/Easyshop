CREATE TABLE `changes` (
	`shop` text NOT NULL,
	`version` integer NOT NULL,
	`request` text NOT NULL,
	`entry` text,
	PRIMARY KEY(`shop`, `version`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `request_per_shop` ON `changes` (`shop`,`request`);--> statement-breakpoint
CREATE TABLE `records` (
	`shop` text NOT NULL,
	`kind` text NOT NULL,
	`id` text NOT NULL,
	`data` text NOT NULL,
	PRIMARY KEY(`shop`, `kind`, `id`)
);
