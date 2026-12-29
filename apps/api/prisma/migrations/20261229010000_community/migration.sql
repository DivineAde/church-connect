CREATE TYPE "WelfareType" AS ENUM ('FOOD', 'EDUCATION', 'MEDICAL', 'FINANCIAL', 'EMERGENCY', 'HOME_VISIT', 'HOSPITAL_VISIT');

CREATE TYPE "WelfareStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'APPROVED', 'REJECTED', 'IN_PROGRESS', 'FULFILLED', 'CLOSED');

CREATE TYPE "VolunteerStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED', 'INACTIVE');

CREATE TYPE "ShiftStatus" AS ENUM ('SIGNED_UP', 'ATTENDED', 'ABSENT');

CREATE TABLE "welfare_requests" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "requesterId" UUID,
    "contactName" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "type" "WelfareType" NOT NULL,
    "details" TEXT NOT NULL,
    "status" "WelfareStatus" NOT NULL DEFAULT 'SUBMITTED',
    "officerId" UUID,
    "redactedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "welfare_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "welfare_notes" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "welfare_notes_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "welfare_notes" ADD CONSTRAINT "welfare_notes_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "welfare_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "volunteer_profiles" (
    "userId" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "phone" TEXT NOT NULL,
    "skills" TEXT NOT NULL,
    "interests" TEXT,
    "availability" TEXT NOT NULL,
    "status" "VolunteerStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "volunteer_profiles_pkey" PRIMARY KEY ("userId")
);

CREATE TABLE "volunteer_opportunities" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "departmentId" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "places" INTEGER,
    "cancelledAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "volunteer_opportunities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "volunteer_shifts" (
    "id" UUID NOT NULL,
    "opportunityId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "status" "ShiftStatus" NOT NULL DEFAULT 'SIGNED_UP',
    "minutes" INTEGER NOT NULL DEFAULT 0,
    "reminderSentAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "volunteer_shifts_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "volunteer_shifts" ADD CONSTRAINT "volunteer_shifts_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "volunteer_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "welfare_requests_churchId_status_idx" ON "welfare_requests"("churchId", "status");
CREATE INDEX "welfare_requests_requesterId_idx" ON "welfare_requests"("requesterId");
CREATE INDEX "welfare_requests_officerId_idx" ON "welfare_requests"("officerId");
CREATE INDEX "welfare_notes_requestId_idx" ON "welfare_notes"("requestId");
CREATE INDEX "volunteer_profiles_churchId_status_idx" ON "volunteer_profiles"("churchId", "status");
CREATE INDEX "volunteer_opportunities_churchId_startsAt_idx" ON "volunteer_opportunities"("churchId", "startsAt");
CREATE UNIQUE INDEX "volunteer_shifts_opportunityId_userId_key" ON "volunteer_shifts"("opportunityId", "userId");
CREATE INDEX "volunteer_shifts_userId_idx" ON "volunteer_shifts"("userId");
