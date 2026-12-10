-- Add one-level replies, heart reactions, and one pinned top-level comment per recipe.
ALTER TABLE recipe_comments
  ADD COLUMN IF NOT EXISTS parent_comment_id BIGINT REFERENCES recipe_comments(id) ON DELETE CASCADE;

ALTER TABLE recipe_comments
  ADD COLUMN IF NOT EXISTS pinned_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS recipe_comments_parent_idx
  ON recipe_comments(parent_comment_id, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS recipe_comments_one_pinned_idx
  ON recipe_comments(recipe_id)
  WHERE pinned_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS recipe_comment_likes (
  comment_id BIGINT NOT NULL REFERENCES recipe_comments(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (comment_id, user_id)
);

CREATE INDEX IF NOT EXISTS recipe_comment_likes_comment_idx
  ON recipe_comment_likes(comment_id);

ALTER TABLE recipe_comment_likes ENABLE ROW LEVEL SECURITY;
