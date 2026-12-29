CREATE TYPE "ContentKind" AS ENUM ('SERVICE', 'LEADER', 'SERMON', 'OUTREACH');

CREATE TYPE "FilePurpose" AS ENUM ('MEMBER_PHOTO', 'EVENT_IMAGE', 'ANNOUNCEMENT_ATTACHMENT', 'WELFARE_DOCUMENT', 'CHURCH_LOGO');

ALTER TABLE "church_settings" ADD COLUMN "welcome" TEXT, ADD COLUMN "about" TEXT, ADD COLUMN "accent" TEXT;

ALTER TABLE "announcements" ADD COLUMN "isPublic" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "content_items" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "kind" "ContentKind" NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "body" TEXT,
    "url" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "content_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "file_assets" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "purpose" "FilePurpose" NOT NULL,
    "ownerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "uploadedById" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "file_assets_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "content_items_churchId_kind_position_idx" ON "content_items"("churchId", "kind", "position");
CREATE UNIQUE INDEX "file_assets_key_key" ON "file_assets"("key");
CREATE INDEX "file_assets_churchId_purpose_ownerId_idx" ON "file_assets"("churchId", "purpose", "ownerId");
