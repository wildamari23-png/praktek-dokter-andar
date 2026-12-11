-- Database schema for Praktek Dokter Andar Digital Signature QR System
-- Cloudflare D1 (SQLite)

CREATE TABLE IF NOT EXISTS doctor_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  doctor_name TEXT NOT NULL,
  practice_title TEXT NOT NULL,
  location_name TEXT NOT NULL,
  location_address TEXT NOT NULL,
  sip_number TEXT DEFAULT '',
  str_number TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  practice_hours TEXT DEFAULT '',
  signature_mode TEXT NOT NULL DEFAULT 'calligraphy',
  signature_font TEXT NOT NULL DEFAULT 'Great Vibes',
  signature_color TEXT NOT NULL DEFAULT '#0f2d52',
  signature_text TEXT NOT NULL DEFAULT 'dr. Andar Jimmy Pintabar',
  signature_image TEXT DEFAULT '',
  stamp_style TEXT NOT NULL DEFAULT 'round',
  stamp_color TEXT NOT NULL DEFAULT '#1d4ed8',
  stamp_top_text TEXT NOT NULL DEFAULT 'PRAKTEK DOKTER UMUM',
  stamp_bottom_text TEXT NOT NULL DEFAULT 'APOTEK AGUNG • JL. LINTAS MELAWI, SINTANG',
  pin_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS signatures (
  id TEXT PRIMARY KEY,
  doc_type TEXT NOT NULL,
  doc_number TEXT DEFAULT '',
  patient_name TEXT DEFAULT '',
  issue_date TEXT NOT NULL,
  notes TEXT DEFAULT '',
  verification_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  scan_count INTEGER NOT NULL DEFAULT 0,
  last_scanned_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_signatures_created_at ON signatures(created_at DESC);
