-- Safe additive migration: user nickname + instrument optional model/serial and inventory fields

-- 1. Add nullable nickname first to backfill existing rows safely without data loss
ALTER TABLE "usuarios" ADD COLUMN IF NOT EXISTS "nickname" VARCHAR(40);

-- Backfill unique normalized nicknames for any existing user without nickname
WITH numbered AS (
  SELECT
    id,
    LOWER(REGEXP_REPLACE(SPLIT_PART(email, '@', 1), '[^a-zA-Z0-9._-]', '', 'g')) AS base_nick,
    ROW_NUMBER() OVER (
      PARTITION BY LOWER(REGEXP_REPLACE(SPLIT_PART(email, '@', 1), '[^a-zA-Z0-9._-]', '', 'g'))
      ORDER BY creado_en ASC, id ASC
    ) AS rn
  FROM "usuarios"
  WHERE "nickname" IS NULL
)
UPDATE "usuarios" u
SET "nickname" = CASE
  WHEN LENGTH(n.base_nick) < 3 THEN 'usr_' || SUBSTRING(REPLACE(u.id::text, '-', ''), 1, 8)
  WHEN n.rn > 1 THEN LEFT(n.base_nick, 30) || '_' || SUBSTRING(REPLACE(u.id::text, '-', ''), 1, 4)
  ELSE LEFT(n.base_nick, 35)
END
FROM numbered n
WHERE u.id = n.id;

ALTER TABLE "usuarios" ALTER COLUMN "nickname" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "usuarios_nickname_key" ON "usuarios"("nickname");

-- 2. Allow NULL on modelo and numero_serie in instrumentos, plus cantidad/ubicacion/fecha_adquisicion
ALTER TABLE "instrumentos" ALTER COLUMN "modelo" DROP NOT NULL;
ALTER TABLE "instrumentos" ALTER COLUMN "numero_serie" DROP NOT NULL;
UPDATE "instrumentos" SET "numero_serie" = NULL WHERE BTRIM("numero_serie") = '';
UPDATE "instrumentos" SET "modelo" = NULL WHERE BTRIM("modelo") = '';

ALTER TABLE "instrumentos" ADD COLUMN IF NOT EXISTS "cantidad" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "instrumentos" ADD COLUMN IF NOT EXISTS "ubicacion" VARCHAR(120) NOT NULL DEFAULT 'Almacén Central';
ALTER TABLE "instrumentos" ADD COLUMN IF NOT EXISTS "fecha_adquisicion" DATE;
