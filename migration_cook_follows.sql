CREATE TABLE IF NOT EXISTS cook_follows (
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, followed_user_id),
  CHECK (follower_id <> followed_user_id)
);
CREATE INDEX IF NOT EXISTS cook_follows_followed_idx ON cook_follows(followed_user_id);
