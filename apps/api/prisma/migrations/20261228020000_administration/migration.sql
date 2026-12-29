CREATE TYPE "MemberStatus" AS ENUM ('PENDING', 'ACTIVE', 'INACTIVE', 'TRANSFERRED', 'ARCHIVED');

CREATE TYPE "Gender" AS ENUM ('FEMALE', 'MALE');

CREATE TYPE "VisitorStatus" AS ENUM ('NEW', 'CONTACT_PENDING', 'CONTACTED', 'FOLLOW_UP_SCHEDULED', 'INTERESTED', 'CONVERTED', 'CLOSED');

CREATE TYPE "ContactMethod" AS ENUM ('CALL', 'VISIT', 'MESSAGE', 'EMAIL', 'NOTE');

CREATE TYPE "SessionKind" AS ENUM ('SUNDAY', 'MIDWEEK', 'SPECIAL', 'EVENT', 'DEPARTMENT');

CREATE TYPE "CheckInMethod" AS ENUM ('MANUAL', 'QR');

CREATE TYPE "EventCategory" AS ENUM ('SERVICE', 'CONFERENCE', 'CRUSADE', 'RETREAT', 'SEMINAR', 'YOUTH', 'TRAINING', 'OUTREACH');

CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');

CREATE TABLE "members" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "userId" UUID,
    "number" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "gender" "Gender",
    "dateOfBirth" DATE,
    "address" TEXT,
    "status" "MemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "joinedAt" DATE,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "members_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "membership_history" (
    "id" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "fromStatus" "MemberStatus",
    "toStatus" "MemberStatus" NOT NULL,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membership_history_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "visitors" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "firstVisit" DATE NOT NULL,
    "service" TEXT,
    "consent" BOOLEAN NOT NULL,
    "status" "VisitorStatus" NOT NULL DEFAULT 'NEW',
    "assignedToId" UUID,
    "nextFollowUpAt" TIMESTAMPTZ(3),
    "memberId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "visitors_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "visitor_follow_ups" (
    "id" UUID NOT NULL,
    "visitorId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "method" "ContactMethod" NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visitor_follow_ups_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "departments" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "department_memberships" (
    "departmentId" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "isLeader" BOOLEAN NOT NULL DEFAULT false,
    "joinedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMPTZ(3),

    CONSTRAINT "department_memberships_pkey" PRIMARY KEY ("departmentId", "memberId")
);

CREATE TABLE "service_sessions" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "SessionKind" NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "departmentId" UUID,
    "eventId" UUID,
    "checkInCode" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "attendance_records" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "memberId" UUID,
    "visitorId" UUID,
    "method" "CheckInMethod" NOT NULL,
    "recordedById" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_records_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "EventCategory" NOT NULL,
    "location" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "capacity" INTEGER,
    "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "event_registrations" (
    "eventId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "remindedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("eventId", "userId")
);

CREATE TABLE "announcements" (
    "id" UUID NOT NULL,
    "churchId" UUID NOT NULL,
    "departmentId" UUID,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "authorId" UUID NOT NULL,
    "publishAt" TIMESTAMPTZ(3),
    "expiresAt" TIMESTAMPTZ(3),
    "sendEmail" BOOLEAN NOT NULL DEFAULT false,
    "emailedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "announcement_reads" (
    "announcementId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "readAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "announcement_reads_pkey" PRIMARY KEY ("announcementId", "userId")
);

CREATE UNIQUE INDEX "members_userId_key" ON "members"("userId");

CREATE UNIQUE INDEX "members_churchId_number_key" ON "members"("churchId", "number");

CREATE INDEX "members_churchId_status_idx" ON "members"("churchId", "status");

CREATE INDEX "members_churchId_lastName_idx" ON "members"("churchId", "lastName");

CREATE INDEX "members_email_idx" ON "members"("email");

CREATE INDEX "members_phone_idx" ON "members"("phone");

CREATE INDEX "membership_history_memberId_idx" ON "membership_history"("memberId");

CREATE INDEX "visitors_churchId_status_idx" ON "visitors"("churchId", "status");

CREATE INDEX "visitors_churchId_assignedToId_idx" ON "visitors"("churchId", "assignedToId");

CREATE INDEX "visitors_phone_idx" ON "visitors"("phone");

CREATE INDEX "visitor_follow_ups_visitorId_idx" ON "visitor_follow_ups"("visitorId");

CREATE UNIQUE INDEX "departments_churchId_name_key" ON "departments"("churchId", "name");

CREATE INDEX "department_memberships_memberId_idx" ON "department_memberships"("memberId");

CREATE UNIQUE INDEX "service_sessions_checkInCode_key" ON "service_sessions"("checkInCode");

CREATE INDEX "service_sessions_churchId_startsAt_idx" ON "service_sessions"("churchId", "startsAt");

CREATE UNIQUE INDEX "attendance_records_sessionId_memberId_key" ON "attendance_records"("sessionId", "memberId");

CREATE UNIQUE INDEX "attendance_records_sessionId_visitorId_key" ON "attendance_records"("sessionId", "visitorId");

CREATE INDEX "attendance_records_memberId_idx" ON "attendance_records"("memberId");

CREATE INDEX "events_churchId_startsAt_idx" ON "events"("churchId", "startsAt");

CREATE INDEX "event_registrations_userId_idx" ON "event_registrations"("userId");

CREATE INDEX "announcements_churchId_publishAt_idx" ON "announcements"("churchId", "publishAt");

ALTER TABLE "members" ADD CONSTRAINT "members_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "members" ADD CONSTRAINT "members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "membership_history" ADD CONSTRAINT "membership_history_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "visitors" ADD CONSTRAINT "visitors_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "visitor_follow_ups" ADD CONSTRAINT "visitor_follow_ups_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "visitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "departments" ADD CONSTRAINT "departments_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "department_memberships" ADD CONSTRAINT "department_memberships_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "department_memberships" ADD CONSTRAINT "department_memberships_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "service_sessions" ADD CONSTRAINT "service_sessions_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "service_sessions" ADD CONSTRAINT "service_sessions_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "service_sessions" ADD CONSTRAINT "service_sessions_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "service_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "visitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "events" ADD CONSTRAINT "events_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "announcements" ADD CONSTRAINT "announcements_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "announcements" ADD CONSTRAINT "announcements_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "announcement_reads" ADD CONSTRAINT "announcement_reads_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "announcements"("id") ON DELETE CASCADE ON UPDATE CASCADE;
