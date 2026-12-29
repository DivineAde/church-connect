CREATE TYPE "PrayerCategory" AS ENUM ('FAMILY', 'HEALTH', 'FINANCIAL', 'CAREER', 'EDUCATION', 'SPIRITUAL_GROWTH', 'RELATIONSHIPS', 'THANKSGIVING', 'OTHER');

CREATE TYPE "PrayerStatus" AS ENUM ('PENDING', 'ACKNOWLEDGED', 'PRAYING', 'COMPLETED');

CREATE TYPE "PrayerVisibility" AS ENUM ('PRAYER_TEAM', 'PRIVATE');

CREATE TYPE "CounsellingCategory" AS ENUM ('MARRIAGE', 'RELATIONSHIPS', 'FAMILY', 'PERSONAL', 'SPIRITUAL_GUIDANCE', 'CAREER_GUIDANCE', 'YOUTH', 'OTHER');

CREATE TYPE "CounsellingStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED', 'SCHEDULED', 'COMPLETED', 'CANCELLED');

CREATE TYPE "CounsellingMode" AS ENUM ('IN_PERSON', 'ONLINE');

CREATE TABLE "prayer_requests" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "submitterId" UUID,
    "anonymous" BOOLEAN NOT NULL DEFAULT false,
    "contactName" TEXT,
    "contactDetail" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "PrayerCategory" NOT NULL,
    "visibility" "PrayerVisibility" NOT NULL DEFAULT 'PRIVATE',
    "status" "PrayerStatus" NOT NULL DEFAULT 'PENDING',
    "assignedToId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "prayer_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "counselling_requests" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "requesterId" UUID NOT NULL,
    "category" "CounsellingCategory" NOT NULL,
    "reason" TEXT NOT NULL,
    "mode" "CounsellingMode" NOT NULL,
    "preferredAt" TIMESTAMPTZ(3) NOT NULL,
    "alternativeAt" TIMESTAMPTZ(3),
    "status" "CounsellingStatus" NOT NULL DEFAULT 'PENDING',
    "counsellorId" UUID,
    "scheduledAt" TIMESTAMPTZ(3),
    "venue" TEXT,
    "reminderSentAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "counselling_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "prayer_requests_churchId_status_idx" ON "prayer_requests"("churchId", "status");
CREATE INDEX "prayer_requests_submitterId_idx" ON "prayer_requests"("submitterId");
CREATE INDEX "prayer_requests_assignedToId_idx" ON "prayer_requests"("assignedToId");
CREATE INDEX "counselling_requests_churchId_status_idx" ON "counselling_requests"("churchId", "status");
CREATE INDEX "counselling_requests_requesterId_idx" ON "counselling_requests"("requesterId");
CREATE INDEX "counselling_requests_counsellorId_scheduledAt_idx" ON "counselling_requests"("counsellorId", "scheduledAt");
CREATE INDEX "audit_logs_targetId_idx" ON "audit_logs"("targetId");
