import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { VolunteersService } from '../src/modules/volunteers/volunteers.service';
import { WelfareService } from '../src/modules/welfare/welfare.service';
import { PrismaService } from '../src/database/prisma.service';
import { configureApp } from '../src/setup';

const ORIGIN = process.env.FRONTEND_URL!;
const password = 'correct horse battery';

describe('Community and volunteers', () => {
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
  let admin: Client;
  let pastor: Client;
  let officer: Client;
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
    otherChurchId = (await prisma.church.create({ data: { name: 'Other', slug: `com-${run}` } }))
      .id;
    member = await signIn('wmember', ['MEMBER']);
    admin = await signIn('wadmin', ['CHURCH_ADMIN']);
    pastor = await signIn('wpastor', ['PASTOR']);
    officer = await signIn('wofficer', ['WELFARE_OFFICER']);
    second = await signIn('wofficer2', ['WELFARE_OFFICER']);
    outsider = await signIn('woutsider', ['CHURCH_ADMIN'], otherChurchId);
  });

  afterAll(() => app.close());

  const userId = async (name: string) =>
    (await prisma.user.findFirstOrThrow({ where: { email: mail(name) } })).id;

  it('moves welfare requests through the right hands and hides internal notes', async () => {
    await member
      .post('/welfare', {
        type: 'FOOD',
        contactName: `W${run}`,
        contactPhone: '0800',
        details: 'Household needs food',
      })
      .expect(201);
    const id = (await member.get('/welfare/mine')).body.data[0].id as string;
    await admin.get(`/welfare/${id}`).expect(404);
    await officer.get(`/welfare/${id}`).expect(404);
    const officerId = await userId('wofficer');
    await officer.post(`/welfare/${id}/assign`, { userId: officerId }).expect(403);
    await pastor.post(`/welfare/${id}/assign`, { userId: officerId }).expect(200);
    await second.get(`/welfare/${id}`).expect(404);
    expect(JSON.stringify((await officer.get('/welfare')).body)).not.toContain('needs food');

    const move = (client: Client, status: string) =>
      client.post(`/welfare/${id}/status`, { status });
    await move(pastor, 'APPROVED').expect(409);
    await move(officer, 'VERIFIED').expect(200);
    await move(officer, 'APPROVED').expect(403);
    await officer.post(`/welfare/${id}/notes`, { note: 'Visited the home' }).expect(201);
    const own = (await member.get(`/welfare/${id}`)).body.data;
    expect(own.notes).toEqual([]);
    expect(JSON.stringify(own)).not.toContain('Visited the home');
    await member.post(`/welfare/${id}/notes`, { note: 'x' }).expect(403);
    await move(pastor, 'APPROVED').expect(200);
    await member.post(`/welfare/${id}/withdraw`).expect(409);
    for (const status of ['IN_PROGRESS', 'FULFILLED', 'CLOSED']) {
      await move(officer, status).expect(200);
    }

    const service = app.get(WelfareService);
    expect(await service.redactExpired(undefined)).toBe(0);
    await prisma.$executeRaw`UPDATE "welfare_requests" SET "updatedAt" = now() - interval '3 months' WHERE "id" = ${id}::uuid`;
    await service.redactExpired(2);
    const row = await prisma.welfareRequest.findUniqueOrThrow({
      where: { id },
      include: { notes: true },
    });
    expect(row.details).not.toContain('food');
    expect(row.notes).toEqual([]);
  });

  it('schedules only approved volunteers, without overfilling or clashes', async () => {
    const details = { phone: '0800', skills: 'Cooking', availability: 'Saturdays' };
    await member.post('/volunteers/me', details).expect(200);
    await pastor.post('/volunteers/me', details).expect(200);
    const startsAt = new Date(Date.now() + 2 * 3_600_000);
    const add = async (title: string, places: number) => {
      await admin
        .post('/volunteers/opportunities', {
          title,
          description: 'Help out',
          location: 'Hall',
          startsAt,
          endsAt: new Date(startsAt.getTime() + 7_200_000),
          places,
        })
        .expect(201);
      const list = (await admin.get('/volunteers/opportunities')).body.data;
      return (list as { id: string; title: string }[]).find((o) => o.title === title)!.id;
    };
    const food = await add(`Food ${run}`, 1);
    const clean = await add(`Clean ${run}`, 5);
    const join = (client: Client, id: string) =>
      client.post(`/volunteers/opportunities/${id}/signup`);
    await join(member, food).expect(403);
    const memberId = await userId('wmember');
    await member.post(`/volunteers/${memberId}/status`, { status: 'APPROVED' }).expect(403);
    await outsider.post(`/volunteers/${memberId}/status`, { status: 'APPROVED' }).expect(404);
    for (const id of [memberId, await userId('wpastor')]) {
      await admin.post(`/volunteers/${id}/status`, { status: 'APPROVED' }).expect(200);
    }
    const race = await Promise.all([join(member, food), join(pastor, food)]);
    expect(race.map((r) => r.status).sort()).toEqual([201, 409]);
    const [winner, loser] = race[0]!.status === 201 ? [member, pastor] : [pastor, member];
    await join(winner, clean).expect(409);
    await join(loser, clean).expect(201);
    await member.get(`/volunteers/opportunities/${food}/shifts`).expect(403);

    const count = () =>
      prisma.emailDelivery.count({
        where: { to: mail('wmember'), body: { startsWith: 'Reminder' } },
      });
    await app.get(VolunteersService).remindDue();
    await app.get(VolunteersService).remindDue();
    expect(await count()).toBe(1);

    const shift = (await admin.get(`/volunteers/opportunities/${food}/shifts`)).body.data.shifts[0]
      .id as string;
    const mark = () => admin.post(`/volunteers/shifts/${shift}/attendance`, { attended: true });
    await mark().expect(409);
    await prisma.opportunity.update({
      where: { id: food },
      data: { startsAt: new Date(Date.now() - 3_600_000) },
    });
    await mark().expect(200);
    expect((await winner.get('/volunteers/me')).body.data.hours).toBeGreaterThan(0);
  });
});
