-- Social source data and operator-managed monitoring state.
CREATE TABLE social_platforms (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE social_groups (
  id TEXT PRIMARY KEY,
  platform_id TEXT NOT NULL REFERENCES social_platforms(id),
  external_id TEXT,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (id, platform_id)
);
CREATE UNIQUE INDEX social_groups_external ON social_groups(platform_id, external_id) WHERE external_id IS NOT NULL;
CREATE INDEX social_groups_platform_name ON social_groups(platform_id, name);

CREATE TABLE social_authors (
  id TEXT PRIMARY KEY,
  platform_id TEXT NOT NULL REFERENCES social_platforms(id),
  display_name TEXT,
  external_id TEXT,
  identity_namespace TEXT,
  profile_url TEXT,
  notes TEXT,
  identity_evidence TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (id, platform_id),
  CHECK ((external_id IS NULL AND identity_namespace IS NULL) OR (external_id IS NOT NULL AND identity_namespace IS NOT NULL))
);
CREATE UNIQUE INDEX social_authors_external ON social_authors(platform_id, identity_namespace, external_id) WHERE external_id IS NOT NULL;
CREATE UNIQUE INDEX social_authors_url ON social_authors(platform_id, profile_url) WHERE profile_url IS NOT NULL;

CREATE TABLE social_connections (
  id TEXT PRIMARY KEY,
  platform_id TEXT NOT NULL REFERENCES social_platforms(id),
  connector_type TEXT NOT NULL,
  display_name TEXT NOT NULL,
  source_base_url TEXT NOT NULL,
  allowed_scopes TEXT NOT NULL,
  encrypted_secret TEXT NOT NULL,
  secret_nonce TEXT NOT NULL,
  secret_label TEXT,
  expires_at INTEGER,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  revoked_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (id, platform_id)
);
CREATE INDEX social_connections_platform ON social_connections(platform_id, active);

CREATE TABLE social_desktop_grants (
  id TEXT PRIMARY KEY,
  connection_id TEXT NOT NULL REFERENCES social_connections(id),
  token_hash TEXT NOT NULL UNIQUE,
  scopes TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX social_desktop_grants_connection ON social_desktop_grants(connection_id, expires_at);

CREATE TABLE social_posts (
  id TEXT PRIMARY KEY,
  platform_id TEXT NOT NULL REFERENCES social_platforms(id),
  group_id TEXT,
  external_post_id TEXT NOT NULL,
  source_url TEXT,
  content TEXT,
  published_at TEXT,
  published_precision TEXT CHECK (published_precision IN ('date', 'datetime')),
  source_timezone TEXT,
  author_id TEXT,
  source_author_name TEXT,
  source_author_external_id TEXT,
  source_author_profile_url TEXT,
  author_link_confirmed INTEGER NOT NULL DEFAULT 0 CHECK (author_link_confirmed IN (0, 1)),
  is_follow INTEGER NOT NULL DEFAULT 0 CHECK (is_follow IN (0, 1)),
  category TEXT,
  notes TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (platform_id, external_post_id),
  UNIQUE (id, platform_id),
  FOREIGN KEY (group_id, platform_id) REFERENCES social_groups(id, platform_id),
  FOREIGN KEY (author_id, platform_id) REFERENCES social_authors(id, platform_id)
);
CREATE INDEX social_posts_filter ON social_posts(platform_id, group_id, published_at DESC);
CREATE INDEX social_posts_follow ON social_posts(is_follow, published_at DESC);
CREATE INDEX social_posts_author ON social_posts(author_id, published_at DESC);

CREATE TABLE social_comments (
  id TEXT PRIMARY KEY,
  platform_id TEXT NOT NULL,
  post_id TEXT NOT NULL,
  external_comment_id TEXT NOT NULL,
  parent_comment_id TEXT,
  parent_rule TEXT,
  source_url TEXT,
  content TEXT,
  published_at TEXT,
  published_precision TEXT CHECK (published_precision IN ('date', 'datetime')),
  source_timezone TEXT,
  author_id TEXT,
  source_author_name TEXT,
  source_author_external_id TEXT,
  source_author_profile_url TEXT,
  author_link_confirmed INTEGER NOT NULL DEFAULT 0 CHECK (author_link_confirmed IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (post_id, external_comment_id),
  UNIQUE (id, post_id),
  CHECK (parent_comment_id IS NULL OR parent_comment_id != id),
  FOREIGN KEY (post_id, platform_id) REFERENCES social_posts(id, platform_id),
  FOREIGN KEY (parent_comment_id, post_id) REFERENCES social_comments(id, post_id),
  FOREIGN KEY (author_id, platform_id) REFERENCES social_authors(id, platform_id)
);
CREATE INDEX social_comments_post ON social_comments(post_id, published_at);
CREATE INDEX social_comments_author ON social_comments(author_id, published_at DESC);

CREATE TABLE social_import_batches (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL CHECK (source IN ('csv', 'electron')),
  platform_id TEXT NOT NULL REFERENCES social_platforms(id),
  connection_id TEXT,
  actor_user_id TEXT REFERENCES users(id),
  client_batch_id TEXT,
  payload_hash TEXT,
  status TEXT NOT NULL CHECK (status IN ('preview', 'processing', 'completed', 'failed')),
  total_rows INTEGER NOT NULL DEFAULT 0,
  created_rows INTEGER NOT NULL DEFAULT 0,
  updated_rows INTEGER NOT NULL DEFAULT 0,
  duplicate_rows INTEGER NOT NULL DEFAULT 0,
  conflict_rows INTEGER NOT NULL DEFAULT 0,
  error_rows INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  completed_at INTEGER,
  FOREIGN KEY (connection_id, platform_id) REFERENCES social_connections(id, platform_id)
);
CREATE UNIQUE INDEX social_import_client_batch ON social_import_batches(connection_id, client_batch_id) WHERE client_batch_id IS NOT NULL;
CREATE INDEX social_import_history ON social_import_batches(created_at DESC);

CREATE TABLE social_import_rows (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES social_import_batches(id),
  source_row INTEGER NOT NULL,
  record_type TEXT NOT NULL CHECK (record_type IN ('post', 'comment')),
  status TEXT NOT NULL CHECK (status IN ('new', 'update', 'duplicate', 'conflict', 'error', 'created', 'updated')),
  reason_code TEXT,
  source_ref TEXT,
  normalized_json TEXT,
  UNIQUE (batch_id, source_row)
);

CREATE TABLE social_observations (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES social_posts(id),
  batch_id TEXT NOT NULL REFERENCES social_import_batches(id),
  source_row INTEGER NOT NULL,
  observed_at TEXT,
  observed_trusted INTEGER NOT NULL DEFAULT 0 CHECK (observed_trusted IN (0, 1)),
  interactions INTEGER CHECK (interactions IS NULL OR interactions >= 0),
  likes INTEGER CHECK (likes IS NULL OR likes >= 0),
  shares INTEGER CHECK (shares IS NULL OR shares >= 0),
  comments_reported INTEGER CHECK (comments_reported IS NULL OR comments_reported >= 0),
  views INTEGER CHECK (views IS NULL OR views >= 0),
  imported_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (batch_id, source_row)
);
CREATE INDEX social_observations_latest ON social_observations(post_id, observed_trusted, observed_at DESC);

CREATE TABLE social_author_link_audit (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('post', 'comment')),
  entity_id TEXT NOT NULL,
  old_author_id TEXT REFERENCES social_authors(id),
  new_author_id TEXT REFERENCES social_authors(id),
  actor_user_id TEXT NOT NULL REFERENCES users(id),
  evidence TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX social_author_link_entity ON social_author_link_audit(entity_type, entity_id, created_at);
