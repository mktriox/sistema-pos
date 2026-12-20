-- ============================================================
-- 0004: Agregar email a usuarios y vincular con auth.users
-- ============================================================

SET search_path TO public, auth;

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS email TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_unique
  ON usuarios (email) WHERE email IS NOT NULL;

UPDATE usuarios u
SET email = au.email
FROM auth.users au
WHERE u.id = au.id
  AND u.email IS NULL;

COMMENT ON COLUMN usuarios.email IS 'Email vinculado a auth.users.email';
