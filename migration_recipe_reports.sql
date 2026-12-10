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
