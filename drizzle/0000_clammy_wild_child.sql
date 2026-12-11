CREATE TABLE `fixtures` (
	`id` text PRIMARY KEY NOT NULL,
	`home_id` text NOT NULL,
	`away_id` text NOT NULL,
	`stage` text DEFAULT 'groups' NOT NULL,
	`kickoff` text,
	`venue` text,
	`home_score` integer,
	`away_score` integer,
	`status` text DEFAULT 'scheduled' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `goals` (
	`id` text PRIMARY KEY NOT NULL,
	`fixture_id` text NOT NULL,
	`player_id` text NOT NULL,
	`count` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`birth_date` text NOT NULL,
	`card_key` text NOT NULL,
	`affiliation` text NOT NULL,
	`proof_key` text,
	`position` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`payment` text DEFAULT 'pending' NOT NULL,
	`team_id` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_phone_unique` ON `players` (`phone`);--> statement-breakpoint
CREATE TABLE `teams` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`group_name` text,
	`captain_id` text,
	`payment` text DEFAULT 'pending' NOT NULL
);
