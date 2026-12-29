import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import * as argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { configureApp } from '../src/setup';

const ORIGIN = process.env.FRONTEND_URL!;
const password = 'correct horse battery';

describe('Files, website, accounts and audit', () => {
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
      upload: (purpose: string, ownerId: string, data: Buffer, file: string) =>
        agent
          .post('/api/v1/files')
          .set('Origin', ORIGIN)
          .set('X-CSRF-Token', body.data.token as string)
          .field('purpose', purpose)
          .field('ownerId', ownerId)
          .attach('file', data, file),
      get: (path: string) => agent.get(`/api/v1${path}`),
      post: (path: string, data?: object) => send('post', path, data),
      patch: (path: string, data: object) => send('patch', path, data),
      del: (path: string) => send('delete', path),
    };
  }
  type Client = Awaited<ReturnType<typeof signIn>>;
  let member: Client;
  let admin: Client;
  let officer: Client;

  beforeAll(async () => {
    const ref = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = ref.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    churchId = (await prisma.church.findUniqueOrThrow({ where: { slug: process.env.CHURCH_SLUG } }))
      .id;
    member = await signIn('fmember', ['MEMBER']);
    admin = await signIn('fadmin', ['CHURCH_ADMIN']);
    officer = await signIn('fofficer', ['WELFARE_OFFICER']);
  });

  afterAll(() => app.close());

  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(32)]);
  const userId = async (name: string) =>
    (await prisma.user.findFirstOrThrow({ where: { email: mail(name) } })).id;

  it('keeps welfare documents private and checks file contents', async () => {
    await member
      .post('/welfare', { type: 'MEDICAL', contactName: 'F', contactPhone: '1', details: 'x' })
      .expect(201);
    const id = (await member.get('/welfare/mine')).body.data[0].id as string;
    await member
      .upload('WELFARE_DOCUMENT', id, Buffer.from('<script></script>'), 'a.pdf')
      .expect(400);
    await member.upload('WELFARE_DOCUMENT', id, Buffer.alloc(6 * 1024 * 1024), 'b.pdf').expect(413);
    const file = (
      await member
        .upload('WELFARE_DOCUMENT', id, Buffer.from('%PDF-1.4 bill'), '../../bill.pdf')
        .expect(201)
    ).body.data;
    expect(file.name).toBe('bill.pdf');
    await admin.get(`/files/${file.id}`).expect(404);
    await officer.get(`/files/${file.id}`).expect(404);
    await admin.get(`/files?purpose=WELFARE_DOCUMENT&ownerId=${id}`).expect(404);
    await member.get(`/files/public/${file.id}`).expect(404);
    const got = await member.get(`/files/${file.id}`).expect(200);
    expect(got.headers['content-disposition']).toContain('attachment');
    expect(Buffer.from(got.body as Buffer).toString()).toBe('%PDF-1.4 bill');
    await member.del(`/files/${file.id}`).expect(200);
  });

  it('shows only public content, and only administrators can edit it', async () => {
    await member.get('/settings').expect(403);
    await admin
      .post('/settings/content', { kind: 'SERMON', title: 'x', url: 'javascript:alert(1)' })
      .expect(422);
    await admin.post('/settings', { name: 'RCCG Faith City', accent: '#ffff00' }).expect(400);
    await admin
      .post('/announcements', { title: `Secret ${run}`, body: 'b', publishNow: true })
      .expect(201);
    await admin
      .post('/announcements', { title: `Open ${run}`, body: 'b', publishNow: true, isPublic: true })
      .expect(201);
    const { body } = await member.get('/public/church').expect(200);
    const text = JSON.stringify(body);
    expect(text).toContain(`Open ${run}`);
    expect(text).not.toContain(`Secret ${run}`);
    const logo = (await admin.upload('CHURCH_LOGO', churchId, png, 'logo.png').expect(201)).body
      .data;
    const open = await member.get(`/files/public/${logo.id}`).expect(200);
    expect(open.headers['cross-origin-resource-policy']).toBe('cross-origin');
    await member.upload('CHURCH_LOGO', churchId, png, 'logo.png').expect(404);
    expect(Buffer.from(open.body as Buffer).equals(png)).toBe(true);
    await admin.del(`/files/${logo.id}`).expect(200);
  });

  it('invites and deactivates accounts without escalation, and hides pastoral audit entries', async () => {
    const email = mail('invited');
    await admin.post('/users', { name: 'New', email, roles: ['COUNSELLOR'] }).expect(403);
    await admin.post('/users', { name: 'New', email, roles: ['USHER'] }).expect(201);
    expect(await prisma.emailDelivery.count({ where: { to: email } })).toBe(1);
    const memberId = await userId('fmember');
    await member.post(`/users/${memberId}/active`, { active: false }).expect(403);
    await admin.post(`/users/${memberId}/active`, { active: false }).expect(200);
    await member.get('/auth/me').expect(401);
    await admin.post(`/users/${memberId}/active`, { active: true }).expect(200);
    const log = (await admin.get('/audit?limit=100')).body.data as { action: string }[];
    expect(log.some((r) => r.action === 'users.deactivated')).toBe(true);
    expect(log.some((r) => /^(prayer|counselling|welfare)\./.test(r.action))).toBe(false);
  });
});
