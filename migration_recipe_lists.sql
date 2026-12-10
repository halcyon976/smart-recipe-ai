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
