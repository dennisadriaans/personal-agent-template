CREATE TABLE `user_connections` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`connector_id` text NOT NULL,
	`authorization_endpoint` text,
	`token_endpoint` text,
	`registration_endpoint` text,
	`client_id` text,
	`client_secret` text,
	`pkce_verifier` text,
	`oauth_state` text,
	`redirect_uri` text,
	`resume_url` text,
	`access_token` text,
	`refresh_token` text,
	`scope` text,
	`expires_at` integer,
	`label` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_connections_user_connector_idx` ON `user_connections` (`user_id`,`connector_id`);