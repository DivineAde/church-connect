import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AnnouncementsService } from '../src/modules/announcements/announcements.service';
import { renderEmail } from '../src/modules/mail/templates';
import { PrismaService } from '../src/database/prisma.service';
import { configureApp } from '../src/setup';

const ORIGIN = process.env.FRONTEND_URL!;
const password = 'correct horse battery';

describe('Notifications and reports', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let churchId: string;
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

  beforeAll(async () => {
    const ref = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = ref.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    churchId = (await prisma.church.findUniqueOrThrow({ where: { slug: process.env.CHURCH_SLUG } }))
      .id;
    member = await signIn('nmember', ['MEMBER']);
    admin = await signIn('nadmin', ['CHURCH_ADMIN']);
    pastor = await signIn('npastor', ['PASTOR']);
  });

  afterAll(() => app.close());

  it('notifies in the app and honours the email preference', async () => {
    await member
      .post('/notifications/preferences', { category: 'ANNOUNCEMENTS', email: false })
      .expect(200);
    const title = `News ${run}`;
    await admin
      .post('/announcements', { title, body: 'Hello', publishNow: true, sendEmail: true })
      .expect(201);
    const service = app.get(AnnouncementsService);
    for (let i = 0; i < 20; i++) {
      await service.emailDue();
      if (!(await prisma.announcement.count({ where: { title, emailedAt: null } }))) break;
    }
    const list = (await member.get('/notifications?limit=100')).body.data as {
      id: string;
      title: string;
    }[];
    const mine = list.find((n) => n.title === title)!;
    expect(mine).toBeDefined();
    expect(
      await prisma.emailDelivery.count({ where: { to: mail('nmember'), subject: title } }),
    ).toBe(0);
    expect(
      await prisma.emailDelivery.count({ where: { to: mail('nadmin'), subject: title } }),
    ).toBe(1);
    await admin.post(`/notifications/${mine.id}/read`).expect(404);
    await member.post('/notifications/read-all').expect(200);
    expect((await member.get('/notifications/unread')).body.data.count).toBe(0);
  });

  it('renders email templates with a button for the link', () => {
    const html = renderEmail('Hello', 'Open this:\nhttps://example.com/x');
    expect(html).toContain('href="https://example.com/x"');
    expect(html).toContain('Open ChurchConnect');
  });

  it('limits reports and delivery status by permission', async () => {
    await member.get('/reports/overview').expect(403);
    await member.get('/notifications/deliveries').expect(403);
    const forAdmin = (await admin.get('/reports/overview').expect(200)).body.data;
    expect(forAdmin.totals.members).toBeGreaterThanOrEqual(0);
    expect([forAdmin.prayer, forAdmin.counselling, forAdmin.welfare]).toEqual([null, null, null]);
    expect((await pastor.get('/reports/overview')).body.data.prayer).not.toBeNull();
    await admin.get('/reports/overview?from=2030-01-01&to=2029-01-01').expect(400);
    const sent = (await admin.get('/notifications/deliveries').expect(200)).body.data;
    expect(Object.keys(sent[0])).not.toContain('body');
  });
});
