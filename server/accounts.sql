CREATE TABLE IF NOT EXISTS kidbank_users (
  id uuid PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  progress jsonb NOT NULL,
  version integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS kidbank_sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES kidbank_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days')
);

CREATE INDEX IF NOT EXISTS kidbank_sessions_expiry ON kidbank_sessions (expires_at);
CREATE INDEX IF NOT EXISTS kidbank_sessions_user ON kidbank_sessions (user_id);

CREATE TABLE IF NOT EXISTS kidbank_auth_limits (
  key text PRIMARY KEY,
  attempts integer NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS kidbank_auth_limits_expiry ON kidbank_auth_limits (expires_at);
