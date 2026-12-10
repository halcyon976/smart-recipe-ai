-- Database schema for Smart Recipe AI. Run with psql against your database.
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT TRUE,
  bio TEXT DEFAULT '',
  allergies TEXT[] NOT NULL DEFAULT '{}',
  dietary_preferences TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS allergies TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS dietary_preferences TEXT[] NOT NULL DEFAULT '{}';
CREATE TABLE IF NOT EXISTS recipes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(180) NOT NULL,
  ingredients TEXT NOT NULL,
  steps TEXT NOT NULL,
  cooking_time INTEGER NOT NULL CHECK (cooking_time > 0),
  difficulty VARCHAR(20) NOT NULL DEFAULT 'Easy',
  cuisine VARCHAR(80) NOT NULL DEFAULT 'Other',
  tags TEXT[] NOT NULL DEFAULT '{}',
  image_path TEXT,
  video_path TEXT,
  image_source_url TEXT,
  image_credit TEXT,
  image_license TEXT,
  image_license_url TEXT,
  visibility VARCHAR(10) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private')),
  servings INTEGER CHECK (servings BETWEEN 1 AND 100),
  calories_per_serving INTEGER CHECK (calories_per_serving BETWEEN 0 AND 5000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS visibility VARCHAR(10) NOT NULL DEFAULT 'public';
ALTER TABLE recipes DROP CONSTRAINT IF EXISTS recipes_visibility_check;
ALTER TABLE recipes ADD CONSTRAINT recipes_visibility_check CHECK (visibility IN ('public','private'));
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS servings INTEGER CHECK (servings BETWEEN 1 AND 100);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS calories_per_serving INTEGER CHECK (calories_per_serving BETWEEN 0 AND 5000);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_source_url TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_credit TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_license TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_license_url TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS video_path TEXT;
CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, recipe_id)
);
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
  parent_comment_id BIGINT REFERENCES recipe_comments(id) ON DELETE CASCADE,
  pinned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE recipe_comments ADD COLUMN IF NOT EXISTS parent_comment_id BIGINT REFERENCES recipe_comments(id) ON DELETE CASCADE;
ALTER TABLE recipe_comments ADD COLUMN IF NOT EXISTS pinned_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS recipe_comments_recipe_created_idx ON recipe_comments(recipe_id, created_at DESC);
CREATE INDEX IF NOT EXISTS recipe_comments_parent_idx ON recipe_comments(parent_comment_id, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS recipe_comments_one_pinned_idx ON recipe_comments(recipe_id) WHERE pinned_at IS NOT NULL;
CREATE TABLE IF NOT EXISTS recipe_comment_likes (
  comment_id BIGINT NOT NULL REFERENCES recipe_comments(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX IF NOT EXISTS recipe_comment_likes_comment_idx ON recipe_comment_likes(comment_id);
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
CREATE TABLE IF NOT EXISTS recipe_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS cook_follows (
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, followed_user_id),
  CHECK (follower_id <> followed_user_id)
);
CREATE INDEX IF NOT EXISTS cook_follows_followed_idx ON cook_follows(followed_user_id);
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
CREATE INDEX IF NOT EXISTS recipe_history_user_viewed_idx ON recipe_history(user_id, viewed_at DESC);
CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS password_reset_tokens_user_idx ON password_reset_tokens(user_id);
CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS email_verification_tokens_user_idx ON email_verification_tokens(user_id);

-- These tables are accessed only by the Express server through its private
-- PostgreSQL connection. Do not expose them through Supabase's public Data API.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_comment_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE cook_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.session ENABLE ROW LEVEL SECURITY;
