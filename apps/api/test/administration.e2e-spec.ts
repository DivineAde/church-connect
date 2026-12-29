import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { configureApp } from '../src/setup';

const ORIGIN = process.env.FRONTEND_URL!;
const password = 'correct horse battery';

describe('Church administration', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let churchId: string;
  let otherChurchId: string;
  const run = Date.now();
  const mail = (name: string) => `${name}-${run}@example.com`;

  async function signIn(name: string, roles: string[], church = churchId) {
    await prisma.user.create({
      data: {
        churchId: church,
        email: mail(name),
        name,
        passwordHash: await argon2.hash(password),
        emailVerifiedAt: new Date(),
        roles: { create: roles.map((role) => ({ role })) },
      },
    });
    const agent = request.agent(app.getHttpServer());
    const { body } = await agent.get('/api/v1/auth/csrf');
    const send = (method: 'post' | 'patch' | 'delete', path: string, data?: object) =>
      agent[method](`/api/v1${path}`)
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', body.data.token as string)
        .send(data);
    await send('post', '/auth/login', { email: mail(name), password }).expect(200);
    return {
      get: (path: string) => agent.get(`/api/v1${path}`),
      post: (path: string, data?: object) => send('post', path, data),
      patch: (path: string, data: object) => send('patch', path, data),
      del: (path: string) => send('delete', path),
    };
  }
  type Client = Awaited<ReturnType<typeof signIn>>;
  let admin: Client;
  let member: Client;
  let leader: Client;
  let officer: Client;
  let outsider: Client;
  let memberId: string;
  let leaderMemberId: string;

  beforeAll(async () => {
    const ref = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = ref.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    const church = await prisma.church.findUniqueOrThrow({
      where: { slug: process.env.CHURCH_SLUG },
    });
    churchId = church.id;
    otherChurchId = (await prisma.church.create({ data: { name: 'Other', slug: `other-${run}` } }))
      .id;
    admin = await signIn('admin', ['CHURCH_ADMIN']);
    member = await signIn('member', ['MEMBER']);
    leader = await signIn('leader', ['DEPARTMENT_LEADER']);
    officer = await signIn('officer', ['FOLLOW_UP_OFFICER']);
    outsider = await signIn('outsider', ['CHURCH_ADMIN'], otherChurchId);
    const add = async (name: string) =>
      (
        await admin
          .post('/members', { firstName: name, lastName: `T${run}`, email: mail(name) })
          .expect(201)
      ).body.data.id;
    memberId = await add('member');
    leaderMemberId = await add('leader');
  });

  afterAll(async () => {
    for (const id of [churchId, otherChurchId]) {
      const mine = id === otherChurchId ? {} : { title: { contains: String(run) } };
      await prisma.announcement.deleteMany({ where: { churchId: id, ...mine } });
      await prisma.serviceSession.deleteMany({ where: { churchId: id, ...mine } });
      await prisma.event.deleteMany({ where: { churchId: id, ...mine } });
    }
    await prisma.department.deleteMany({ where: { name: { contains: String(run) } } });
    await prisma.visitor.deleteMany({ where: { lastName: `T${run}` } });
    await prisma.member.deleteMany({ where: { lastName: `T${run}` } });
    const users = await prisma.user.findMany({
      where: { email: { endsWith: `-${run}@example.com` } },
    });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: users.map((u) => u.id) } } });
    await prisma.eventRegistration.deleteMany({
      where: { userId: { in: users.map((u) => u.id) } },
    });
    await prisma.emailDelivery.deleteMany({ where: { to: { endsWith: `-${run}@example.com` } } });
    await prisma.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
    await prisma.church.delete({ where: { id: otherChurchId } });
    await app.close();
  });

  it('keeps member records from members and from other churches', async () => {
    await member.get('/members').expect(403);
    await outsider.get(`/members/${memberId}`).expect(404);
    await outsider.patch(`/members/${memberId}`, { firstName: 'X', lastName: 'Y' }).expect(404);
    const list = await outsider.get('/members').expect(200);
    expect(list.body.meta.total).toBe(0);
  });

  it('warns about duplicates and imports row by row', async () => {
    await admin.post('/members', { firstName: 'member', lastName: `T${run}` }).expect(409);
    const csv = `firstName,lastName,status\nAda,T${run},active\nBola,T${run},nonsense\nmember,T${run},active`;
    const res = await admin.post('/members/import', { csv }).expect(200);
    expect(res.body.data.created).toBe(1);
    expect(res.body.data.skipped).toHaveLength(2);
    const file = await admin.get('/members/export').expect(200);
    expect(file.body.data.csv).toContain(`"T${run}"`);
  });

  it('takes a public visitor only with consent, scopes officers, and converts once', async () => {
    const anon = request.agent(app.getHttpServer());
    const csrf = (await anon.get('/api/v1/auth/csrf')).body.data.token as string;
    const register = (consent: boolean) =>
      anon
        .post('/api/v1/visitors/register')
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', csrf)
        .send({ firstName: 'Guest', lastName: `T${run}`, phone: 'guest-phone', consent });
    await register(false).expect(422);
    await register(true).expect(201);
    const found = await admin.get(`/visitors?search=T${run}`).expect(200);
    const id = found.body.data[0].id as string;
    await officer.get(`/visitors/${id}`).expect(404);
    const officers = await admin.get('/visitors/officers').expect(200);
    const userId = officers.body.data.find((o: { name: string }) => o.name === 'officer').id;
    await admin.post(`/visitors/${id}/assign`, { userId }).expect(200);
    await officer
      .post(`/visitors/${id}/follow-ups`, { method: 'CALL', note: 'Spoke', status: 'CONTACTED' })
      .expect(201);
    await officer.post(`/visitors/${id}/convert`).expect(403);
    await admin.post(`/visitors/${id}/convert`).expect(201);
    await admin.post(`/visitors/${id}/convert`).expect(409);
  });

  it('limits a leader to their own department', async () => {
    for (const name of [`Choir ${run}`, `Media ${run}`]) {
      await admin.post('/departments', { name }).expect(201);
    }
    const all = (await admin.get('/departments').expect(200)).body.data as {
      id: string;
      name: string;
    }[];
    const choir = all.find((d) => d.name === `Choir ${run}`)!.id;
    const media = all.find((d) => d.name === `Media ${run}`)!.id;
    await admin
      .post(`/departments/${choir}/members`, { memberId: leaderMemberId, isLeader: true })
      .expect(201);
    await leader.post(`/departments/${choir}/members`, { memberId }).expect(201);
    await leader.post(`/departments/${media}/members`, { memberId }).expect(403);
    await leader.get(`/departments/${media}/members`).expect(403);
    await member.get(`/departments/${choir}/members`).expect(403);
    const post = { title: `Note ${run}`, body: 'Rehearsal', publishNow: true };
    await leader.post('/announcements', { ...post, departmentId: media }).expect(403);
    await leader.post('/announcements', post).expect(403);
    await leader.post('/announcements', { ...post, departmentId: choir }).expect(201);
    const seen = await member.get('/announcements').expect(200);
    expect(seen.body.data.map((a: { title: string }) => a.title)).toContain(`Note ${run}`);
  });

  it('checks a member in by code once, and only near the start time', async () => {
    const open = async (startsAt: Date) => {
      const res = await admin
        .post('/attendance/sessions', { title: `Service ${run}`, kind: 'SUNDAY', startsAt })
        .expect(201);
      return (await admin.get(`/attendance/sessions/${res.body.data.id}`)).body.data;
    };
    const today = await open(new Date());
    const later = await open(new Date(Date.now() + 3 * 86_400_000));
    await member.post('/attendance/check-in', { code: later.checkInCode }).expect(400);
    await member.post('/attendance/check-in', { code: today.checkInCode }).expect(200);
    await member.post('/attendance/check-in', { code: today.checkInCode }).expect(409);
    await admin.post(`/attendance/sessions/${today.id}/records`, { memberId }).expect(409);
    await member.get('/attendance/sessions').expect(403);
  });

  it('enforces event capacity and hides drafts', async () => {
    const startsAt = new Date(Date.now() + 86_400_000 * 5);
    await admin
      .post('/events', {
        title: `Retreat ${run}`,
        description: 'Two days',
        category: 'RETREAT',
        location: 'Hall',
        startsAt,
        endsAt: new Date(startsAt.getTime() + 3_600_000),
        capacity: 1,
      })
      .expect(201);
    const mine = (list: { id: string; title: string }[]) =>
      list.find((e) => e.title === `Retreat ${run}`);
    expect(mine((await member.get('/events')).body.data)).toBeUndefined();
    const id = mine((await admin.get('/events')).body.data)!.id;
    await member.post(`/events/${id}/register`).expect(409);
    await admin.post(`/events/${id}/publish`).expect(200);
    const results = await Promise.all([
      member.post(`/events/${id}/register`),
      leader.post(`/events/${id}/register`),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    await member.get(`/events/${id}/registrations`).expect(403);
  });
});
