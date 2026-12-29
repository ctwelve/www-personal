CREATE TABLE IF NOT EXISTS webmention_inbox (
  site text NOT NULL,
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fingerprint text NOT NULL,
  source text NOT NULL,
  target text NOT NULL,
  host text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  due timestamptz DEFAULT now(),
  job bigint NOT NULL DEFAULT 0,
  attempts integer NOT NULL DEFAULT 0,
  state text NOT NULL DEFAULT 'unverified'
    CHECK (state IN ('unverified', 'pending', 'approved', 'withdrawn', 'rejected')),
  revision integer NOT NULL DEFAULT 0,
  metadata jsonb,
  UNIQUE(site, fingerprint)
);

CREATE INDEX IF NOT EXISTS webmention_due ON webmention_inbox (site, due);

CREATE INDEX IF NOT EXISTS webmention_recent ON webmention_inbox (site, submitted_at);

CREATE TABLE IF NOT EXISTS webmention_blocks (
  site text NOT NULL,
  host text NOT NULL,
  PRIMARY KEY (site, host)
);

CREATE TABLE IF NOT EXISTS webmention_outbox (
  site text NOT NULL,
  fingerprint text NOT NULL,
  source text NOT NULL,
  target text NOT NULL,
  version text NOT NULL,
  PRIMARY KEY (site, fingerprint)
);

CREATE TABLE IF NOT EXISTS webmention_publications (
  site text NOT NULL,
  source text NOT NULL,
  version text,
  lease_until timestamptz,
  generation bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (site, source)
);
