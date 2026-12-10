-- Run once in Supabase SQL Editor to add the pending app features.
-- Statements are safe to rerun: columns, tables, and indexes use IF NOT EXISTS.

-- Diet and allergy preferences.
ALTER TABLE users ADD COLUMN IF NOT EXISTS allergies TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS dietary_preferences TEXT[] NOT NULL DEFAULT '{}';

-- Public/private recipes and nutrition details.
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS visibility VARCHAR(10) NOT NULL DEFAULT 'public';
ALTER TABLE recipes DROP CONSTRAINT IF EXISTS recipes_visibility_check;
ALTER TABLE recipes ADD CONSTRAINT recipes_visibility_check CHECK (visibility IN ('public','private'));
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS servings INTEGER CHECK (servings BETWEEN 1 AND 100);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS calories_per_serving INTEGER CHECK (calories_per_serving BETWEEN 0 AND 5000);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS video_path TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_source_url TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_credit TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_license TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_license_url TEXT;

-- Recipe ratings and comments.
CREATE TABLE IF NOT EXISTS recipe_ratings (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, recipe_id)
);
CREATE INDEX IF NOT EXISTS recipe_ratings_recipe_idx ON recipe_ratings(recipe_id);
CREATE TABLE IF NOT EXISTS recipe_comments (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  body VARCHAR(1000) NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS recipe_comments_recipe_created_idx ON recipe_comments(recipe_id, created_at DESC);

-- Cook follow relationships.
CREATE TABLE IF NOT EXISTS cook_follows (
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, followed_user_id),
  CHECK (follower_id <> followed_user_id)
);
CREATE INDEX IF NOT EXISTS cook_follows_followed_idx ON cook_follows(followed_user_id);

-- Named public/private recipe lists and their contents.
CREATE TABLE IF NOT EXISTS recipe_lists (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  visibility VARCHAR(10) NOT NULL DEFAULT 'private' CHECK (visibility IN ('public','private')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id,name)
);
CREATE TABLE IF NOT EXISTS recipe_list_items (
  list_id BIGINT NOT NULL REFERENCES recipe_lists(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (list_id,recipe_id)
);
CREATE INDEX IF NOT EXISTS recipe_list_items_recipe_idx ON recipe_list_items(recipe_id);

-- Recipe moderation reports.
CREATE TABLE IF NOT EXISTS recipe_reports (
  id BIGSERIAL PRIMARY KEY,
  recipe_id INTEGER REFERENCES recipes(id) ON DELETE SET NULL,
  recipe_title VARCHAR(180) NOT NULL,
  reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reason VARCHAR(40) NOT NULL CHECK (reason IN ('spam','abuse','unsafe','copyright','other')),
  details VARCHAR(500) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','dismissed','removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS recipe_reports_status_created_idx ON recipe_reports(status,created_at DESC);
