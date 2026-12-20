CREATE TABLE social_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

ALTER TABLE social_posts ADD COLUMN category_id TEXT REFERENCES social_categories(id);
ALTER TABLE social_posts ADD COLUMN group_managed INTEGER NOT NULL DEFAULT 0 CHECK (group_managed IN (0, 1));
ALTER TABLE social_authors ADD COLUMN category_id TEXT REFERENCES social_categories(id);
ALTER TABLE social_authors ADD COLUMN group_id TEXT REFERENCES social_groups(id);

CREATE INDEX social_posts_category ON social_posts(category_id);
CREATE INDEX social_authors_category ON social_authors(category_id);
CREATE INDEX social_authors_group ON social_authors(group_id);

CREATE TRIGGER social_authors_group_platform_insert
BEFORE INSERT ON social_authors
WHEN NEW.group_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM social_groups WHERE id=NEW.group_id AND platform_id=NEW.platform_id
)
BEGIN
  SELECT RAISE(ABORT, 'INVALID_GROUP');
END;

CREATE TRIGGER social_authors_group_platform_update
BEFORE UPDATE OF group_id,platform_id ON social_authors
WHEN NEW.group_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM social_groups WHERE id=NEW.group_id AND platform_id=NEW.platform_id
)
BEGIN
  SELECT RAISE(ABORT, 'INVALID_GROUP');
END;

INSERT INTO social_categories(id,name)
SELECT lower(hex(randomblob(16))), trimmed FROM (
  SELECT DISTINCT trim(category, char(9,10,11,12,13,32,160,5760,8192,8193,8194,8195,8196,8197,8198,8199,8200,8201,8202,8232,8233,8239,8287,12288,65279)) AS trimmed
  FROM social_posts WHERE category IS NOT NULL
) WHERE trimmed <> '';

UPDATE social_posts SET category_id = (
  SELECT id FROM social_categories
  WHERE name = trim(social_posts.category, char(9,10,11,12,13,32,160,5760,8192,8193,8194,8195,8196,8197,8198,8199,8200,8201,8202,8232,8233,8239,8287,12288,65279))
) WHERE category IS NOT NULL;

UPDATE social_posts SET category = (
  SELECT name FROM social_categories WHERE id = social_posts.category_id
);
