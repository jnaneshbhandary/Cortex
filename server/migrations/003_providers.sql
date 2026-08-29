CREATE TABLE IF NOT EXISTS providers (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('openai', 'anthropic', 'google', 'local')),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'error')),
  credential_ciphertext TEXT,
  credential_nonce TEXT,
  credential_auth_tag TEXT,
  credential_key_version TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_tested_at INTEGER,
  last_test_status TEXT CHECK (last_test_status IN ('success', 'failed', 'unavailable'))
);

CREATE INDEX IF NOT EXISTS providers_project_id_idx ON providers(project_id);
CREATE INDEX IF NOT EXISTS providers_type_idx ON providers(project_id, type);
