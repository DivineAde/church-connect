import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { CounsellingService } from '../src/modules/pastoral/counselling.service';
import { PrismaService } from '../src/database/prisma.service';
import { configureApp } from '../src/setup';

const ORIGIN = process.env.FRONTEND_URL!;
const password = 'correct horse battery';

describe('Pastoral care', () => {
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
  let member: Client;
  let other: Client;
  let admin: Client;
  let team: Client;
  let pastor: Client;
  let counsellor: Client;
  let second: Client;
  let outsider: Client;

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
    otherChurchId = (await prisma.church.create({ data: { name: 'Other', slug: `care-${run}` } }))
      .id;
    member = await signIn('pmember', ['MEMBER']);
    other = await signIn('pother', ['DEPARTMENT_LEADER']);
    admin = await signIn('padmin', ['CHURCH_ADMIN']);
    team = await signIn('pteam', ['PRAYER_TEAM_MEMBER']);
    pastor = await signIn('ppastor', ['PASTOR']);
    counsellor = await signIn('pcounsel', ['COUNSELLOR']);
    second = await signIn('pcounsel2', ['COUNSELLOR']);
    outsider = await signIn('poutsider', ['PASTOR'], otherChurchId);
  });

  afterAll(() => app.close());

  const userId = async (name: string) =>
    (await prisma.user.findFirstOrThrow({ where: { email: mail(name) } })).id;
  const pray = (title: string, extra: object = {}) =>
    member
      .post('/prayer-requests', {
        title,
        description: 'Private words',
        category: 'HEALTH',
        ...extra,
      })
      .expect(201);
  const find = async (client: Client, path: string, title: string) =>
    ((await client.get(path)).body.data as { id: string; title: string }[]).find(
      (r) => r.title === title,
    );

  it('keeps anonymous submitters hidden and private requests away from the team', async () => {
    await pray(`Anon ${run}`, { anonymous: true, shareWithTeam: true });
    await pray(`Private ${run}`);
    const anon = (await find(team, '/prayer-requests?limit=100', `Anon ${run}`))!;
    expect(await find(team, '/prayer-requests?limit=100', `Private ${run}`)).toBeUndefined();
    const hidden = (await find(pastor, '/prayer-requests?limit=100', `Private ${run}`))!;
    await team.get(`/prayer-requests/${hidden.id}`).expect(404);

    const submitter = await userId('pmember');
    for (const client of [team, pastor]) {
      const { body } = await client.get(`/prayer-requests/${anon.id}`).expect(200);
      expect(body.data.requester).toBeNull();
      const text = JSON.stringify(body);
      expect(text).not.toContain(submitter);
      expect(text).not.toContain(mail('pmember'));
      expect(text).not.toContain('"by":"pmember"');
    }
    expect((await find(member, '/prayer-requests/mine', `Anon ${run}`))!.id).toBe(anon.id);

    // No access for ordinary members, leaders, church administrators or another church.
    for (const client of [other, admin]) {
      await client.get('/prayer-requests').expect(403);
      await client.get(`/prayer-requests/${anon.id}`).expect(404);
    }
    await outsider.get(`/prayer-requests/${anon.id}`).expect(404);
    await member.post(`/prayer-requests/${anon.id}/status`, { status: 'COMPLETED' }).expect(403);

    await pastor
      .post(`/prayer-requests/${hidden.id}/assign`, { userId: await userId('pteam') })
      .expect(200);
    await team.post(`/prayer-requests/${hidden.id}/status`, { status: 'PRAYING' }).expect(200);
    const emails = await prisma.emailDelivery.findMany({ where: { to: mail('pteam') } });
    expect(emails.length).toBeGreaterThan(0);
    expect(JSON.stringify(emails)).not.toMatch(/Private words|Private \d|HEALTH/);
  });

  it('limits counselling to the assigned counsellor and books without clashes', async () => {
    const at = new Date(Date.now() + 3 * 86_400_000);
    const ask = async (client: Client) => {
      await client
        .post('/counselling', {
          category: 'FAMILY',
          mode: 'ONLINE',
          reason: 'Something personal',
          preferredAt: at,
        })
        .expect(201);
      return (await client.get('/counselling/mine')).body.data[0].id as string;
    };
    const first = await ask(member);
    const clash = await ask(other);
    await admin.get('/counselling').expect(403);
    await admin.get(`/counselling/${first}`).expect(404);
    await counsellor.get(`/counselling/${first}`).expect(404);

    const counsellorId = await userId('pcounsel');
    await counsellor.post(`/counselling/${first}/assign`, { userId: counsellorId }).expect(403);
    await pastor.post(`/counselling/${first}/assign`, { userId: counsellorId }).expect(200);
    await pastor.post(`/counselling/${clash}/assign`, { userId: counsellorId }).expect(200);
    await second.get(`/counselling/${first}`).expect(404);
    const { body } = await counsellor.get('/counselling');
    expect(JSON.stringify(body)).not.toContain('Something personal');
    expect((await counsellor.get(`/counselling/${first}`)).body.data.reason).toBe(
      'Something personal',
    );

    const later = new Date(at.getTime() + 86_400_000);
    await counsellor.post(`/counselling/${first}/schedule`, { startsAt: later }).expect(200);
    await counsellor.post(`/counselling/${first}/accept`).expect(403);
    await member.post(`/counselling/${first}/accept`).expect(200);
    await counsellor.post(`/counselling/${clash}/schedule`, { startsAt: later }).expect(409);
    await counsellor.post(`/counselling/${clash}/schedule`, { startsAt: at }).expect(200);
    await counsellor.post(`/counselling/${first}/complete`).expect(409);
    await other.post(`/counselling/${first}/cancel`).expect(404);

    await prisma.counsellingRequest.update({
      where: { id: first },
      data: { scheduledAt: new Date(Date.now() + 3_600_000) },
    });
    const count = () =>
      prisma.emailDelivery.count({
        where: { to: mail('pmember'), body: { startsWith: 'Reminder' } },
      });
    await app.get(CounsellingService).remindDue();
    await app.get(CounsellingService).remindDue();
    expect(await count()).toBe(1);
    await member.post(`/counselling/${first}/cancel`).expect(200);
    await member.post(`/counselling/${first}/cancel`).expect(409);
  });
});
