CREATE TABLE request_limits (
  quota_key TEXT PRIMARY KEY NOT NULL,
  used INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX request_limits_expiry ON request_limits (expires_at);
--> statement-breakpoint
CREATE TABLE dispatch_receipts (
  receipt_key TEXT PRIMARY KEY NOT NULL,
  dispatch_id TEXT NOT NULL,
  state TEXT NOT NULL,
  provider_id TEXT,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX dispatch_receipts_expiry ON dispatch_receipts (expires_at);
