CREATE TYPE "NotificationCategory" AS ENUM ('ANNOUNCEMENTS', 'EVENTS', 'FOLLOW_UP', 'PASTORAL', 'WELFARE', 'VOLUNTEERING');

CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "category" "NotificationCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "readAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notification_preferences" (
    "userId" UUID NOT NULL,
    "category" "NotificationCategory" NOT NULL,
    "email" BOOLEAN NOT NULL,
    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("userId","category")
);

CREATE INDEX "notifications_userId_createdAt_idx" ON "notifications"("userId", "createdAt");

-- Announcements already published are not announced again.
UPDATE "announcements" SET "emailedAt" = now() WHERE "emailedAt" IS NULL AND "publishAt" <= now();
