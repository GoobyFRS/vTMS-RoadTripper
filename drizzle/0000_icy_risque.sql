CREATE TABLE `loads` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game` text NOT NULL,
	`date` text NOT NULL,
	`driver` text NOT NULL,
	`origin` text NOT NULL,
	`origin_company` text NOT NULL,
	`destination` text NOT NULL,
	`destination_company` text NOT NULL,
	`cargo` text NOT NULL,
	`distance` real NOT NULL,
	`payout_cents` integer NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `loads_game_date_idx` ON `loads` (`game`,`date`);