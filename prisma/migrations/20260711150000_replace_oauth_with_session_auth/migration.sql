-- AlterTable: add password_hash as nullable first, backfill, then enforce NOT NULL
ALTER TABLE "users" ADD COLUMN "password_hash" TEXT;

-- Backfill existing (seed) rows with the known local dev seed password ("supercursos123").
-- There are no production users at the time of this migration (see design.md).
UPDATE "users" SET "password_hash" = '$2b$10$8YF9XeQFC/bz6MrYflAStOdpJoGAmz1lrSfY37hTx/HIYN2Ov7OAq' WHERE "password_hash" IS NULL;

ALTER TABLE "users" ALTER COLUMN "password_hash" SET NOT NULL;

-- DropIndex
DROP INDEX "users_google_id_key";

-- AlterTable: remove Google OAuth column
ALTER TABLE "users" DROP COLUMN "google_id";

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sessions_user_id_key" ON "sessions"("user_id");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
