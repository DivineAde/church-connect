/**
 * Fills one church with made-up but believable records so every screen has something to show.
 * It only adds rows. It never updates or deletes anything you entered, and it runs once.
 * No emails are queued: every reminder and announcement is marked as already sent.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { randomBytes, randomUUID } from 'node:crypto';
import { type Prisma, PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const DOMAIN = 'demo.example.com';
const NOW = new Date();
const DAY = 86_400_000;

// A fixed seed, so two runs on two empty databases look the same.
let state = 2027;
const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
const pick = <T>(list: readonly T[]) => list[int(0, list.length - 1)]!;
const some = <T>(list: readonly T[], share: number) => list.filter(() => random() < share);

/** A day relative to today, at an hour in Lagos (UTC+1). */
function at(days: number, hour = 9, minute = 0) {
  const d = new Date(NOW.getTime() + days * DAY);
  d.setUTCHours(hour - 1, minute, 0, 0);
  return d;
}
const past = (min: number, max: number) => at(-int(min, max), int(8, 19), int(0, 59));
const date = (d: Date) => new Date(d.toISOString().slice(0, 10));
const phone = () => `080${int(0, 9)}000${String(int(0, 9999)).padStart(4, '0')}`;

const FEMALE = [
  'Adaeze',
  'Funmilayo',
  'Ngozi',
  'Blessing',
  'Temitope',
  'Chiamaka',
  'Folake',
  'Ifeoma',
  'Yetunde',
  'Grace',
  'Amarachi',
  'Bukola',
  'Esther',
  'Halima',
  'Omolara',
  'Patience',
  'Kemi',
  'Nneka',
  'Ruth',
  'Titilayo',
  'Uchenna',
  'Damilola',
  'Mercy',
  'Ebere',
] as const;
const MALE = [
  'Tunde',
  'Chidi',
  'Emeka',
  'Segun',
  'Oluwaseun',
  'Ifeanyi',
  'Babajide',
  'Samuel',
  'Kunle',
  'Obinna',
  'David',
  'Femi',
  'Chukwudi',
  'Gbenga',
  'Ibrahim',
  'Joseph',
  'Kayode',
  'Nnamdi',
  'Peter',
  'Rotimi',
  'Uche',
  'Wale',
  'Daniel',
  'Ayodele',
] as const;
const LAST = [
  'Okafor',
  'Adeyemi',
  'Eze',
  'Balogun',
  'Nwosu',
  'Ogunleye',
  'Okonkwo',
  'Adebayo',
  'Obi',
  'Olawale',
  'Chukwu',
  'Afolabi',
  'Ibe',
  'Oyelaran',
  'Umeh',
  'Fashola',
  'Anyanwu',
  'Akinola',
  'Danjuma',
  'Ezekwesili',
  'Lawal',
  'Onyekachi',
  'Salami',
  'Udoh',
] as const;
const STREETS = [
  'Adeniran Ogunsanya Street, Surulere',
  'Allen Avenue, Ikeja',
  'Bode Thomas Street, Surulere',
  'Herbert Macaulay Way, Yaba',
  'Ogudu Road, Ojota',
  'Admiralty Way, Lekki',
  'Ikorodu Road, Maryland',
  'Egbeda Road, Alimosho',
] as const;

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_DATA !== 'true') {
    throw new Error('This is a production setup. Set ALLOW_DEMO_DATA=true if you really mean it.');
  }
  const slug = process.env.CHURCH_SLUG || 'faith-city';
  const church = await prisma.church.findUnique({ where: { slug } });
  if (!church) throw new Error(`No church "${slug}" yet. Run the normal seed first.`);
  const churchId = church.id;
  if (await prisma.user.findFirst({ where: { email: { endsWith: `@${DOMAIN}` } } })) {
    console.log('Demo data is already there. Nothing was added.');
    return;
  }
  const admin = await prisma.user.findFirst({
    where: { churchId, roles: { some: { role: 'SUPER_ADMIN' } } },
    orderBy: { createdAt: 'asc' },
    include: { member: true },
  });
  if (!admin) throw new Error('No super admin yet. Run the normal seed with SEED_ADMIN_* set.');

  // With DEMO_PASSWORD you can sign in as the demo staff. Without it nobody can.
  const chosen = process.env.DEMO_PASSWORD;
  if (chosen && chosen.length < 12) throw new Error('DEMO_PASSWORD needs at least 12 characters');
  const passwordHash = await argon2.hash(chosen || randomBytes(32).toString('hex'), {
    type: argon2.argon2id,
  });

  await prisma.$transaction((db) => fill(db, churchId, admin, passwordHash), {
    maxWait: 20_000,
    timeout: 180_000,
  });
  console.log('Demo data added.');
  if (chosen) {
    console.log(`Staff sign-ins use your DEMO_PASSWORD: pastor, churchadmin, followup, prayer,
counsellor, welfare, usher, leader (each @${DOMAIN}).`);
  }
}

async function fill(
  db: Prisma.TransactionClient,
  churchId: string,
  admin: { id: string; name: string; email: string; member: { id: string } | null },
  passwordHash: string,
) {
  // ---- Accounts ----
  const account = async (key: string, name: string, roles: string[]) =>
    db.user.create({
      data: {
        churchId,
        name,
        email: `${key}@${DOMAIN}`,
        passwordHash,
        emailVerifiedAt: past(100, 300),
        createdAt: past(100, 300),
        roles: { create: roles.map((role) => ({ role })) },
      },
    });
  const pastor = await account('pastor', 'Pastor Samuel Adeyemi', ['PASTOR']);
  const officeAdmin = await account('churchadmin', 'Folake Ogunleye', ['CHURCH_ADMIN']);
  const followUp = await account('followup', 'Blessing Nwosu', ['FOLLOW_UP_OFFICER']);
  const prayer = await account('prayer', 'Ruth Okonkwo', ['PRAYER_TEAM_MEMBER']);
  const counsellor = await account('counsellor', 'Grace Afolabi', ['COUNSELLOR']);
  const welfare = await account('welfare', 'Joseph Eze', ['WELFARE_OFFICER']);
  const usher = await account('usher', 'Kunle Balogun', ['USHER']);
  const leader = await account('leader', 'Chiamaka Obi', ['DEPARTMENT_LEADER']);
  const staff = [pastor, officeAdmin, followUp, prayer, counsellor, welfare, usher, leader];

  const people = [];
  for (let i = 0; i < 16; i++) {
    const first = i % 2 ? pick(MALE) : pick(FEMALE);
    const last = pick(LAST);
    people.push(await account(`member${i + 1}`, `${first} ${last}`, ['MEMBER']));
  }

  // ---- Members ----
  const numbers = await db.member.findMany({ where: { churchId }, select: { number: true } });
  let next = Math.max(0, ...numbers.map((n) => Number(n.number.replace(/\D/g, '')) || 0));
  const members: Prisma.MemberCreateManyInput[] = [];
  const addMember = (
    firstName: string,
    lastName: string,
    gender: 'FEMALE' | 'MALE' | null,
    userId: string | null,
    email: string | null,
    status: Prisma.MemberCreateManyInput['status'] = 'ACTIVE',
  ) => {
    // A third joined in the last three months, so growth shows on the dashboard.
    const joined = random() < 0.33 ? past(2, 85) : past(95, 900);
    const row = {
      id: randomUUID(),
      churchId,
      userId,
      number: `M${String(++next).padStart(5, '0')}`,
      firstName,
      lastName,
      gender,
      email,
      phone: phone(),
      dateOfBirth: date(at(-int(16 * 365, 68 * 365))),
      address: `${int(1, 90)} ${pick(STREETS)}, Lagos`,
      status,
      joinedAt: date(joined),
      createdAt: joined,
    };
    members.push(row);
    return row.id;
  };
  const adminMemberId =
    admin.member?.id ?? addMember('Parish', 'Administrator', null, admin.id, admin.email);
  for (const u of [...staff, ...people]) {
    const parts = u.name.replace('Pastor ', '').split(' ');
    const gender = (FEMALE as readonly string[]).includes(parts[0]!) ? 'FEMALE' : 'MALE';
    addMember(parts[0]!, parts[1]!, gender, u.id, u.email);
  }
  for (let i = 0; i < 96; i++) {
    const female = random() < 0.56;
    const first = female ? pick(FEMALE) : pick(MALE);
    const last = pick(LAST);
    const roll = random();
    const status =
      roll < 0.86 ? 'ACTIVE' : roll < 0.93 ? 'PENDING' : roll < 0.97 ? 'INACTIVE' : 'TRANSFERRED';
    addMember(
      first,
      last,
      female ? 'FEMALE' : 'MALE',
      null,
      random() < 0.6 ? `${first}.${last}${i}@${DOMAIN}`.toLowerCase() : null,
      status,
    );
  }
  await db.member.createMany({ data: members });
  await db.membershipHistory.createMany({
    data: members.map((m) => ({
      memberId: m.id!,
      toStatus: m.status!,
      actorId: officeAdmin.id,
      createdAt: m.createdAt,
    })),
  });
  const active = members.filter((m) => m.status === 'ACTIVE').map((m) => m.id!);
  const memberOf = (userId: string) => members.find((m) => m.userId === userId)!.id!;

  // ---- Departments ----
  const teams = [
    ['Choir', 'Leads worship on Sundays and at special programmes.'],
    ['Ushering', 'Welcomes people, seats them and keeps the count.'],
    ['Media', 'Sound, projection, recording and the church online.'],
    ['Children', 'Teaches and cares for children during services.'],
    ['Youth', 'Fellowship and mentoring for teenagers and young adults.'],
    ['Prayer team', 'Intercedes for the church and for every request sent in.'],
    ['Welfare', 'Visits, supports and follows up members in need.'],
    ['Protocol', 'Receives guests and keeps programmes on time.'],
  ] as const;
  const departments = [];
  for (const [index, [name, description]] of teams.entries()) {
    const department = await db.department.upsert({
      where: { churchId_name: { churchId, name } },
      update: {},
      create: { churchId, name, description },
    });
    departments.push(department);
    const chiefs = index === 0 ? [memberOf(leader.id)] : [];
    const joiners = [...new Set([...chiefs, ...some(active, 0.14), pick(active), pick(active)])];
    await db.departmentMembership.createMany({
      data: joiners.map((memberId, i) => ({
        departmentId: department.id,
        memberId,
        isLeader: i === 0,
        joinedAt: past(30, 400),
      })),
      skipDuplicates: true,
    });
  }

  // ---- Visitors and follow-up ----
  const stages = [
    'NEW',
    'NEW',
    'NEW',
    'CONTACT_PENDING',
    'CONTACT_PENDING',
    'CONTACTED',
    'CONTACTED',
    'CONTACTED',
    'FOLLOW_UP_SCHEDULED',
    'FOLLOW_UP_SCHEDULED',
    'FOLLOW_UP_SCHEDULED',
    'INTERESTED',
    'INTERESTED',
    'CONVERTED',
    'CONVERTED',
    'CONVERTED',
    'CLOSED',
  ] as const;
  const notes = [
    ['CALL', 'Spoke on the phone. Enjoyed the worship and asked about the midweek service.'],
    ['MESSAGE', 'Sent a welcome message with service times.'],
    ['VISIT', 'Visited at home with a member of the welfare team. Warm conversation.'],
    ['CALL', 'No answer. Will try again in the evening.'],
    ['NOTE', 'Would like to join the choir after the foundation class.'],
  ] as const;
  const visitorIds: string[] = [];
  for (let i = 0; i < 34; i++) {
    const firstName = i % 2 ? pick(MALE) : pick(FEMALE);
    const lastName = pick(LAST);
    const status = stages[i % stages.length]!;
    const visited = status === 'NEW' ? past(0, 10) : past(8, 120);
    const contacted = !['NEW', 'CONTACT_PENDING'].includes(status);
    const visitor = await db.visitor.create({
      data: {
        churchId,
        firstName,
        lastName,
        phone: phone(),
        email: random() < 0.5 ? `${firstName}.${lastName}.v${i}@${DOMAIN}`.toLowerCase() : null,
        firstVisit: date(visited),
        service: pick(['Sunday service', 'Digging Deep', 'Faith Clinic', 'Youth programme']),
        consent: true,
        status,
        assignedToId: status === 'NEW' ? null : followUp.id,
        nextFollowUpAt: status === 'FOLLOW_UP_SCHEDULED' ? at(int(1, 10), 17) : null,
        memberId: status === 'CONVERTED' ? pick(active) : null,
        createdAt: visited,
        followUps: contacted
          ? {
              create: some(notes, 0.45)
                .concat([notes[1]])
                .map(([method, note], n) => ({
                  authorId: followUp.id,
                  method,
                  note,
                  createdAt: new Date(Math.min(NOW.getTime(), visited.getTime() + (n + 1) * DAY)),
                })),
            }
          : undefined,
      },
    });
    visitorIds.push(visitor.id);
  }

  // ---- Events ----
  const programmes = [
    [
      'Cross-over thanksgiving night',
      'SERVICE',
      1,
      500,
      'Praise, testimonies and prayer into the new year.',
    ],
    [
      'Youth conference: Built to last',
      'YOUTH',
      9,
      200,
      'A day of teaching, worship and career talks.',
    ],
    ['Workers in training', 'TRAINING', 16, 80, 'For everyone joining a department this quarter.'],
    ['Marriage seminar', 'SEMINAR', 24, 60, 'Couples and intending couples are welcome.'],
    ['Community medical outreach', 'OUTREACH', 33, 150, 'Free health checks for our neighbours.'],
    ['Ministers retreat', 'RETREAT', -20, 50, 'Two days set apart for leaders and ministers.'],
    ['Harvest thanksgiving', 'SERVICE', -48, 600, 'Our annual thanksgiving celebration.'],
    ['Open air crusade', 'CRUSADE', -75, 1000, 'Three evenings of the gospel in our community.'],
  ] as const;
  const events = [];
  for (const [title, category, days, capacity, description] of programmes) {
    const event = await db.event.create({
      data: {
        churchId,
        title,
        category,
        capacity,
        description,
        location: category === 'OUTREACH' ? 'Community hall' : 'Church auditorium',
        startsAt: at(days, category === 'SERVICE' ? 20 : 10),
        endsAt: at(days, category === 'SERVICE' ? 23 : 15),
        status: 'PUBLISHED',
        createdAt: at(Math.min(days - 30, -2)),
      },
    });
    events.push({ ...event, days });
    const going = [...some(people, 0.6), ...some(staff, 0.4), ...(days < 20 ? [admin] : [])];
    await db.eventRegistration.createMany({
      data: going.map((u) => ({ eventId: event.id, userId: u.id, remindedAt: NOW })),
      skipDuplicates: true,
    });
  }

  // ---- Services and attendance ----
  const sinceSunday = new Date(NOW.getTime() + 3_600_000).getUTCDay() || 7;
  const services: {
    title: string;
    kind: 'SUNDAY' | 'MIDWEEK' | 'EVENT';
    days: number;
    hour: number;
    share: number;
    eventId?: string;
  }[] = [];
  for (let week = 0; week < 12; week++) {
    const sunday = -sinceSunday - week * 7;
    services.push({
      title: 'Sunday service',
      kind: 'SUNDAY',
      days: sunday,
      hour: 8,
      share: 0.78 - week * 0.022,
    });
    services.push({
      title: 'Digging Deep',
      kind: 'MIDWEEK',
      days: sunday + 2,
      hour: 18,
      share: 0.34 - week * 0.008,
    });
  }
  for (const e of events.filter((e) => e.days < 0)) {
    services.push({
      title: e.title,
      kind: 'EVENT',
      days: e.days,
      hour: 10,
      share: 0.6,
      eventId: e.id,
    });
  }
  for (const s of services.filter((s) => s.days < 0)) {
    const startsAt = at(s.days, s.hour);
    const present = [
      ...new Set([...some(active, s.share), ...(random() < 0.75 ? [adminMemberId] : [])]),
    ];
    const guests = s.kind === 'SUNDAY' ? some(visitorIds, 0.14) : [];
    await db.serviceSession.create({
      data: {
        churchId,
        title: s.title,
        kind: s.kind,
        startsAt,
        eventId: s.eventId,
        checkInCode: randomBytes(32).toString('base64url'),
        createdAt: startsAt,
        records: {
          createMany: {
            data: [
              ...present.map((memberId) => ({
                memberId,
                method: random() < 0.55 ? ('QR' as const) : ('MANUAL' as const),
                recordedById: usher.id,
                createdAt: startsAt,
              })),
              ...guests.map((visitorId) => ({
                visitorId,
                method: 'MANUAL' as const,
                recordedById: usher.id,
                createdAt: startsAt,
              })),
            ],
          },
        },
      },
    });
  }

  // ---- Announcements ----
  const news = [
    [
      'Thanksgiving Sunday',
      'Come with your family and a testimony. Service starts at 8:00 am.',
      true,
    ],
    [
      'Foundation class starts',
      'New members can register at the information desk after service.',
      true,
    ],
    ['Choir rehearsal moved', 'Rehearsal holds on Saturday at 4:00 pm this week.', false],
    [
      'House fellowship resumes',
      'Find the centre nearest to you and join on Sunday evening.',
      true,
    ],
    ['Workers meeting', 'All workers meet after the second service. Please be punctual.', false],
    [
      'Welfare collection',
      'Food items for families in need can be dropped at the church office.',
      true,
    ],
  ] as const;
  for (const [i, [title, body, isPublic]] of news.entries()) {
    const publishAt = at(-(i * 4 + 1), 12);
    await db.announcement.create({
      data: {
        churchId,
        title,
        body,
        isPublic,
        departmentId: title.startsWith('Choir') ? departments[0]!.id : null,
        authorId: officeAdmin.id,
        publishAt,
        emailedAt: NOW,
        createdAt: publishAt,
        reads: { create: some(people, 0.5).map((u) => ({ userId: u.id })) },
      },
    });
  }

  // ---- Prayer ----
  const requests = [
    [
      'Healing for my mother',
      'HEALTH',
      'My mother has surgery next week. Please pray for a safe recovery.',
    ],
    ['A new job', 'CAREER', 'I have two interviews this month and need favour.'],
    ['Thanksgiving for our baby', 'THANKSGIVING', 'We welcomed a healthy girl. We are grateful.'],
    ['Exam success', 'EDUCATION', 'My final examinations begin soon.'],
    ['Peace at home', 'FAMILY', 'Please pray for understanding in our family.'],
    ['Business breakthrough', 'FINANCIAL', 'Sales have been slow since the middle of the year.'],
    ['Growing in faith', 'SPIRITUAL_GROWTH', 'I want to be more consistent in prayer and study.'],
    ['Journey mercies', 'OTHER', 'Our family is travelling for the holidays.'],
  ] as const;
  const progress = ['PENDING', 'ACKNOWLEDGED', 'PRAYING', 'PRAYING', 'COMPLETED'] as const;
  for (let i = 0; i < 16; i++) {
    const [title, category, description] = requests[i % requests.length]!;
    const status = progress[i % progress.length]!;
    await db.prayerRequest.create({
      data: {
        churchId,
        submitterId: i % 5 === 4 ? null : i === 0 ? admin.id : people[i % people.length]!.id,
        anonymous: i % 5 === 4,
        title,
        category,
        description,
        visibility: 'PRAYER_TEAM',
        status,
        assignedToId: status === 'PENDING' ? null : prayer.id,
        createdAt: past(1, 60),
      },
    });
  }

  // ---- Counselling ----
  const appointments = [
    ['MARRIAGE', 'We would like premarital guidance.', 'PENDING'],
    ['CAREER_GUIDANCE', 'Choosing between two job offers.', 'PENDING'],
    ['PERSONAL', 'I would like someone to talk to.', 'APPROVED'],
    ['SPIRITUAL_GUIDANCE', 'Questions about serving and calling.', 'SCHEDULED'],
    ['FAMILY', 'Advice on a family matter.', 'SCHEDULED'],
    ['YOUTH', 'Mentoring as I start university.', 'SCHEDULED'],
    ['RELATIONSHIPS', 'Guidance before an important decision.', 'COMPLETED'],
    ['MARRIAGE', 'A follow-up conversation.', 'COMPLETED'],
    ['OTHER', 'A private matter.', 'CANCELLED'],
  ] as const;
  for (const [i, [category, reason, status]] of appointments.entries()) {
    const done = status === 'COMPLETED' || status === 'CANCELLED';
    const when = done ? past(5, 40) : at(int(2, 14), int(10, 16));
    const booked = status === 'SCHEDULED' || status === 'COMPLETED';
    await db.counsellingRequest.create({
      data: {
        churchId,
        requesterId: i === 3 ? admin.id : people[(i * 2) % people.length]!.id,
        category,
        reason,
        status,
        mode: i % 3 === 0 ? 'ONLINE' : 'IN_PERSON',
        preferredAt: when,
        counsellorId: status === 'PENDING' ? null : counsellor.id,
        scheduledAt: booked ? when : null,
        venue: booked ? (i % 3 === 0 ? 'Video call' : 'Counselling room') : null,
        reminderSentAt: NOW,
        createdAt: past(3, 50),
      },
    });
  }

  // ---- Welfare ----
  const needs = [
    ['FOOD', 'Food support for a family of five this month.', 'SUBMITTED'],
    ['MEDICAL', 'Help with the cost of prescribed medicine.', 'UNDER_REVIEW'],
    ['EDUCATION', 'School fees balance for the second term.', 'VERIFIED'],
    ['FINANCIAL', 'Short-term support after losing a job.', 'APPROVED'],
    ['HOSPITAL_VISIT', 'A visit for a member recovering in hospital.', 'IN_PROGRESS'],
    ['HOME_VISIT', 'An elderly member would welcome a visit.', 'FULFILLED'],
    ['EMERGENCY', 'Temporary help after a flood at home.', 'CLOSED'],
    ['FOOD', 'Food items for a widow and her children.', 'FULFILLED'],
    ['MEDICAL', 'Support towards an eye test and glasses.', 'SUBMITTED'],
  ] as const;
  for (const [i, [type, details, status]] of needs.entries()) {
    const who = people[(i * 3) % people.length]!;
    const opened = past(3, 70);
    await db.welfareRequest.create({
      data: {
        churchId,
        requesterId: who.id,
        contactName: who.name,
        contactPhone: phone(),
        type,
        details,
        status,
        officerId: status === 'SUBMITTED' ? null : welfare.id,
        createdAt: opened,
        notes:
          status === 'SUBMITTED'
            ? undefined
            : {
                create: {
                  authorId: welfare.id,
                  body: 'Called the member and agreed the next step.',
                },
              },
      },
    });
  }

  // ---- Volunteering ----
  const volunteers = [...people.slice(0, 11), admin];
  await db.volunteerProfile.createMany({
    data: volunteers.map((u, i) => ({
      userId: u.id,
      churchId,
      phone: phone(),
      skills: pick([
        'Singing, ushering',
        'Sound and video',
        'Teaching children',
        'First aid',
        'Driving, logistics',
      ]),
      availability: pick(['Sundays', 'Saturdays and Sundays', 'Weekday evenings']),
      status: u.id !== admin.id && i % 5 === 4 ? ('PENDING' as const) : ('APPROVED' as const),
    })),
    skipDuplicates: true,
  });
  const duties = [
    ['Sanctuary clean-up', 5, 10],
    ['Ushers for thanksgiving', 2, 12],
    ['Children class helpers', 9, 6],
    ['Medical outreach support', 33, 20],
    ['Sound setup for conference', 8, 4],
    ['Hospital visitation', -10, 6],
    ['Food drive packing', -24, 12],
  ] as const;
  for (const [title, days, places] of duties) {
    await db.opportunity.create({
      data: {
        churchId,
        title,
        places,
        description: `Volunteers needed: ${title.toLowerCase()}. Please arrive 30 minutes early.`,
        location: 'Church premises',
        startsAt: at(days, 9),
        endsAt: at(days, 12),
        shifts: {
          create: some(volunteers, 0.4)
            .slice(0, places)
            .map((u) => ({
              userId: u.id,
              status: days < 0 ? ('ATTENDED' as const) : ('SIGNED_UP' as const),
              minutes: days < 0 ? 180 : 0,
              reminderSentAt: NOW,
            })),
        },
      },
    });
  }

  // ---- Notices for the super admin ----
  await db.notification.createMany({
    data: (
      [
        ['ANNOUNCEMENTS', 'New announcement', '/dashboard/announcements'],
        ['EVENTS', 'An event you joined is coming up', '/dashboard/events'],
        ['FOLLOW_UP', 'A new visitor needs follow-up', '/dashboard/visitors'],
        ['PASTORAL', 'A new request is waiting', '/dashboard/prayer'],
        ['WELFARE', 'A welfare request was updated', '/dashboard/welfare'],
        ['VOLUNTEERING', 'A volunteer signed up', '/dashboard/volunteer'],
      ] as const
    ).map(([category, title, path], i) => ({
      userId: admin.id,
      category,
      title,
      path,
      createdAt: at(-i, 9),
      readAt: i > 2 ? NOW : null,
    })),
  });

  // ---- Public parish pages (only the lists you have left empty) ----
  const content = {
    SERVICE: [
      ['Sunday service', 'Sundays, 8:00 am'],
      ['Digging Deep', 'Tuesdays, 6:00 pm'],
      ['Faith Clinic', 'Thursdays, 6:00 pm'],
    ],
    LEADER: [
      ['Pastor Samuel Adeyemi', 'Parish pastor'],
      ['Folake Ogunleye', 'Church administrator'],
    ],
    SERMON: [
      ['Standing firm', 'Sunday teaching'],
      ['The generous heart', 'Sunday teaching'],
    ],
    OUTREACH: [
      ['Community food drive', 'Last Saturday of the month'],
      ['School supplies support', 'Every new session'],
    ],
  } as const;
  for (const kind of Object.keys(content) as (keyof typeof content)[]) {
    if (await db.contentItem.findFirst({ where: { churchId, kind } })) continue;
    await db.contentItem.createMany({
      data: content[kind].map(([title, subtitle], position) => ({
        churchId,
        kind,
        title,
        subtitle,
        position,
      })),
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
