CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a_id UUID NOT NULL REFERENCES users(id),
  user_b_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (user_a_id < user_b_id),
  UNIQUE(user_a_id, user_b_id)
);
CREATE INDEX IF NOT EXISTS chats_user_b_idx ON chats(user_b_id);
INSERT INTO users(id,name) VALUES
('11111111-1111-4111-8111-111111111111','Alice'),
('22222222-2222-4222-8222-222222222222','Bob')
ON CONFLICT DO NOTHING;
