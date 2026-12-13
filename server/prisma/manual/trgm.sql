-- Прискорення пошуку ILIKE '%...%' (Prisma: contains + mode: insensitive).
-- Prisma не описує GIN-індекси з operator class у schema.prisma, тому додається власною міграцією:
--   npx prisma migrate dev --create-only --name trgm   (вставити SQL у створений migration.sql)
--   npx prisma migrate dev
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS "Event_title_trgm_idx" ON "Event" USING GIN (title gin_trgm_ops);
