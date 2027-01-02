import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { configureApp } from '../src/setup';

const ORIGIN = process.env.FRONTEND_URL!;
const password = 'correct horse battery';

describe('Authentication and permissions', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const run = Date.now();
  const email = `member-${run}@example.com`;
  const adminEmail = `admin-${run}@example.com`;

  beforeAll(async () => {
    const ref = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = ref.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    const users = await prisma.user.findMany({
      where: { email: { endsWith: `-${run}@example.com` } },
    });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: users.map((u) => u.id) } } });
    await prisma.emailDelivery.deleteMany({ where: { to: { endsWith: `-${run}@example.com` } } });
    await prisma.member.deleteMany({ where: { email: { endsWith: `-${run}@example.com` } } });
    await prisma.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
    await app.close();
  });

  async function browser() {
    const agent = request.agent(app.getHttpServer());
    const { body } = await agent.get('/api/v1/auth/csrf').expect(200);
    const post = (path: string, data: object = {}) =>
      agent
        .post(`/api/v1${path}`)
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', body.data.token as string)
        .send(data);
    const put = (path: string, data: object) =>
      agent
        .put(`/api/v1${path}`)
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', body.data.token as string)
        .send(data);
    return { agent, post, put };
  }

  async function emailedToken(to: string) {
    const mail = await prisma.emailDelivery.findFirstOrThrow({
      where: { to },
      orderBy: { createdAt: 'desc' },
    });
    return mail.body.split('#token=')[1]!.split('\n')[0]!;
  }

  async function signUp(address: string) {
    const b = await browser();
    await b.post('/auth/register', { email: address, name: 'Test Person', password }).expect(201);
    await b.post('/auth/verify-email', { token: await emailedToken(address) }).expect(200);
    await b.post('/auth/login', { email: address, password }).expect(200);
    return b;
  }

  const refreshCookie = (res: request.Response) =>
    ([] as string[])
      .concat(res.headers['set-cookie'] ?? [])
      .find((c) => c.startsWith('cc_refresh='))!
      .split(';')[0]!;

  it('rejects a write without a CSRF token', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('Origin', ORIGIN)
      .send({ email, password })
      .expect(403);
  });

  it('requires verification, then signs in with HttpOnly cookies', async () => {
    const b = await browser();
    await b.post('/auth/register', { email, name: 'Test Person', password }).expect(201);
    await b.post('/auth/login', { email, password }).expect(403);
    const token = await emailedToken(email);
    await b.post('/auth/verify-email', { token }).expect(200);
    await b.post('/auth/verify-email', { token }).expect(400);
    const res = await b.post('/auth/login', { email, password }).expect(200);
    expect(String(res.headers['set-cookie'])).toContain('HttpOnly');
    const me = await b.agent.get('/api/v1/auth/me').expect(200);
    expect(me.body.data.roles).toEqual(['MEMBER']);
  });

  it('resends the verification email, but not too soon or too often', async () => {
    const to = `slow-${run}@example.com`;
    const b = await browser();
    await b.post('/auth/register', { email: to, name: 'Test Person', password }).expect(201);
    const sent = () => prisma.emailDelivery.count({ where: { to } });
    const wait = () =>
      prisma.accountToken.updateMany({
        where: { user: { email: to } },
        data: { createdAt: new Date(Date.now() - 61_000) },
      });
    const resend = async () => {
      const again = await browser();
      await again.post('/auth/resend-verification', { email: to }).expect(200);
    };

    await resend(); // within the first minute
    expect(await sent()).toBe(1);
    for (let i = 0; i < 6; i++) {
      await wait();
      await resend();
    }
    expect(await sent()).toBe(5);
    await b.post('/auth/verify-email', { token: await emailedToken(to) }).expect(200);
  });

  it('puts a verified newcomer on the register as pending, or links the record staff made', async () => {
    const fresh = `fresh-${run}@example.com`;
    await signUp(fresh);
    const created = await prisma.member.findFirstOrThrow({ where: { email: fresh } });
    expect(created).toMatchObject({ status: 'PENDING', firstName: 'Test', lastName: 'Person' });
    expect(created.userId).not.toBeNull();

    const known = `known-${run}@example.com`;
    const { churchId } = created;
    await prisma.member.create({
      data: { churchId, number: `K${run}`, firstName: 'Ada', lastName: 'Obi', email: known },
    });
    await signUp(known);
    const linked = await prisma.member.findMany({ where: { email: known } });
    expect(linked).toHaveLength(1);
    expect(linked[0]).toMatchObject({ status: 'ACTIVE', firstName: 'Ada' });
    expect(linked[0]!.userId).not.toBeNull();
  });

  it('refuses a member the user list and self-assigned roles', async () => {
    const b = await browser();
    await b.post('/auth/login', { email, password }).expect(200);
    await b.agent.get('/api/v1/users').expect(403);
    const me = await b.agent.get('/api/v1/auth/me');
    await b.put(`/users/${me.body.data.id}/roles`, { roles: ['SUPER_ADMIN'] }).expect(403);
  });

  it('rotates the refresh token and revokes the session if an old one returns', async () => {
    const b = await browser();
    const first = refreshCookie(await b.post('/auth/login', { email, password }).expect(200));
    const second = refreshCookie(await b.post('/auth/refresh').expect(200));
    expect(second).not.toBe(first);
    // Move the rotation outside the grace period, then replay the old token.
    await prisma.refreshSession.updateMany({
      where: { id: first.split('=')[1]!.split('.')[0] },
      data: { rotatedAt: new Date(Date.now() - 60_000) },
    });
    const csrf = (await request(app.getHttpServer()).get('/api/v1/auth/csrf')).body.data.token;
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrf)
      .set('Cookie', [first, `cc_csrf=${csrf}`])
      .expect(401);
    await b.agent.get('/api/v1/auth/me').expect(401);
  });

  it('ends access immediately on logout', async () => {
    const b = await browser();
    const res = await b.post('/auth/login', { email, password }).expect(200);
    const access = ([] as string[])
      .concat(res.headers['set-cookie'] ?? [])
      .find((c) => c.startsWith('cc_access='))!
      .split(';')[0]!;
    await b.post('/auth/logout').expect(200);
    await request(app.getHttpServer()).get('/api/v1/auth/me').set('Cookie', access).expect(401);
  });

  it('resets a password once and ends existing sessions', async () => {
    const signedIn = await browser();
    await signedIn.post('/auth/login', { email, password }).expect(200);
    const b = await browser();
    await b.post('/auth/forgot-password', { email }).expect(200);
    const token = await emailedToken(email);
    const next = 'a different long passphrase';
    await b.post('/auth/reset-password', { token, password: next }).expect(200);
    await b.post('/auth/reset-password', { token, password: next }).expect(400);
    await signedIn.agent.get('/api/v1/auth/me').expect(401);
    await b.post('/auth/login', { email, password }).expect(401);
    await b.post('/auth/login', { email, password: next }).expect(200);
  });

  it('lets an administrator assign roles, but not above their own access', async () => {
    const admin = await signUp(adminEmail);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: adminEmail } });
    await prisma.userRole.create({ data: { userId: user.id, role: 'CHURCH_ADMIN' } });
    const target = await prisma.user.findUniqueOrThrow({ where: { email } });

    const list = await admin.agent.get(`/api/v1/users?search=${run}`).expect(200);
    expect(list.body.meta.total).toBe(5);
    await admin.put(`/users/${target.id}/roles`, { roles: ['USHER'] }).expect(200);
    await admin.put(`/users/${target.id}/roles`, { roles: ['SUPER_ADMIN'] }).expect(403);
    await admin.put(`/users/${target.id}/roles`, { roles: ['WELFARE_OFFICER'] }).expect(403);
  });

  it('locks an account after repeated wrong passwords', async () => {
    const b = await browser();
    for (let i = 0; i < 5; i++) {
      await b.post('/auth/login', { email: adminEmail, password: 'wrong' }).expect(401);
    }
    await b.post('/auth/login', { email: adminEmail, password }).expect(401);
  });
});
