-- Migración inicial para Enero Claro (Cloudflare D1: enero-claro-db)
CREATE TABLE IF NOT EXISTS access_codes (
  code TEXT PRIMARY KEY,
  plan_days INTEGER NOT NULL CHECK (plan_days IN (14, 21)),
  status TEXT NOT NULL DEFAULT 'unused' CHECK (status IN ('unused', 'active')),
  pin_hash TEXT,
  device_tokens TEXT NOT NULL DEFAULT '[]',
  note TEXT DEFAULT '',
  mp_payment_id TEXT UNIQUE,
  progress_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_access_codes_status ON access_codes(status);
CREATE INDEX IF NOT EXISTS idx_access_codes_created ON access_codes(created_at DESC);
