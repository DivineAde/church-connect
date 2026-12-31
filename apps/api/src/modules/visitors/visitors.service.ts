import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { can, requireAny } from '../../common/access/access';
import { toDate } from '../../common/validation/fields';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import type { CurrentAuth } from '../auth/guards';
import { permissionsFor } from '../auth/guards';
import { MailService } from '../mail/mail.service';
import { MembersService } from '../members/members.service';
import type { AssignDto, FollowUpDto, VisitorDto, VisitorQueryDto } from './visitors.controller';

@Injectable()
export class VisitorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly members: MembersService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async publicChurch() {
    const church = await this.prisma.church.findUniqueOrThrow({
      where: { slug: this.config.get('CHURCH_SLUG', { infer: true }) },
    });
    return { id: church.id, name: church.name };
  }

  create(churchId: string, dto: VisitorDto) {
    const { firstVisit, consent, ...rest } = dto;
    return this.prisma.visitor.create({
      data: {
        ...rest,
        consent,
        churchId,
        firstVisit: toDate(firstVisit) ?? new Date(),
      },
    });
  }

  /** Officers see only the visitors assigned to them. */
  private scope(auth: CurrentAuth): Prisma.VisitorWhereInput {
    requireAny(auth, 'visitors.manage', 'visitors.follow_up');
    return {
      churchId: auth.churchId,
      ...(!can(auth, 'visitors.manage') && { assignedToId: auth.id }),
    };
  }

  async list(auth: CurrentAuth, q: VisitorQueryDto) {
    const where: Prisma.VisitorWhereInput = {
      ...this.scope(auth),
      status: q.status,
      ...(q.search && {
        OR: (['firstName', 'lastName', 'phone', 'email'] as const).map((field) => ({
          [field]: { contains: q.search, mode: 'insensitive' as const },
        })),
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.visitor.findMany({
        where,
        orderBy: [{ createdAt: q.sortOrder }, { id: 'asc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.visitor.count({ where }),
    ]);
    return { items, total };
  }

  async get(auth: CurrentAuth, id: string) {
    const visitor = await this.prisma.visitor.findFirst({
      where: { ...this.scope(auth), id },
      include: { followUps: { orderBy: { createdAt: 'desc' } } },
    });
    if (!visitor) throw new NotFoundException('That visitor was not found.');
    const possibleDuplicates = await this.prisma.visitor.count({
      where: {
        churchId: auth.churchId,
        id: { not: id },
        OR: [
          ...(visitor.phone ? [{ phone: visitor.phone }] : []),
          ...(visitor.email ? [{ email: visitor.email }] : []),
        ],
      },
    });
    return { ...visitor, possibleDuplicates };
  }

  async officers(churchId: string) {
    const users = await this.prisma.user.findMany({
      where: { churchId, status: 'ACTIVE', emailVerifiedAt: { not: null } },
      include: { roles: true },
    });
    return users
      .filter((u) => permissionsFor(u.roles.map((r) => r.role)).includes('visitors.follow_up'))
      .map((u) => ({ id: u.id, name: u.name }));
  }

  async assign(auth: CurrentAuth, id: string, dto: AssignDto) {
    await this.get(auth, id);
    const officer = (await this.officers(auth.churchId)).find((o) => o.id === dto.userId);
    if (!officer) throw new NotFoundException('That follow-up officer was not found.');
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: officer.id } });
    await this.prisma.$transaction(async (tx) => {
      await tx.visitor.update({
        where: { id },
        data: { assignedToId: officer.id, status: 'CONTACT_PENDING' },
      });
      // No visitor details in email: the officer reads them after signing in.
      await this.mail.queue(tx, {
        to: user.email,
        subject: 'A visitor was assigned to you',
        notify: {
          category: 'FOLLOW_UP',
          title: 'A visitor was assigned to you',
          path: '/dashboard/visitors',
        },
        body: `Sign in to ChurchConnect to see who to follow up:\n${this.config.get('FRONTEND_URL', { infer: true })}/dashboard/visitors`,
      });
    });
  }

  async addFollowUp(auth: CurrentAuth, id: string, dto: FollowUpDto) {
    const visitor = await this.get(auth, id);
    if (visitor.status === 'CONVERTED')
      throw new ConflictException('This visitor is now a member.');
    await this.prisma.$transaction([
      this.prisma.visitorFollowUp.create({
        data: { visitorId: id, authorId: auth.id, method: dto.method, note: dto.note },
      }),
      this.prisma.visitor.update({
        where: { id },
        data: { status: dto.status, nextFollowUpAt: toDate(dto.nextFollowUpAt) ?? null },
      }),
    ]);
  }

  async convert(auth: CurrentAuth, id: string) {
    await this.get(auth, id);
    return this.prisma.$transaction(async (tx) => {
      // Claim first, so two clicks cannot create two members.
      const claimed = await tx.visitor.updateMany({
        where: { id, churchId: auth.churchId, memberId: null },
        data: { status: 'CONVERTED' },
      });
      if (!claimed.count) throw new ConflictException('This visitor is already a member.');
      const v = await tx.visitor.findUniqueOrThrow({ where: { id } });
      // They may have registered an account already, which gave them a record.
      const own =
        v.email &&
        (await tx.member.findFirst({
          where: {
            churchId: auth.churchId,
            email: v.email,
            firstName: { equals: v.firstName, mode: 'insensitive' },
            lastName: { equals: v.lastName, mode: 'insensitive' },
            status: { not: 'ARCHIVED' },
          },
        }));
      if (own) {
        await tx.visitor.update({ where: { id }, data: { memberId: own.id } });
        return own;
      }
      const member = await tx.member.create({
        data: {
          churchId: auth.churchId,
          number: await this.members.nextNumber(tx, auth.churchId),
          firstName: v.firstName,
          lastName: v.lastName,
          email: v.email,
          phone: v.phone,
          status: 'PENDING',
          joinedAt: new Date(),
        },
      });
      await tx.membershipHistory.create({
        data: { memberId: member.id, toStatus: 'PENDING', actorId: auth.id },
      });
      await tx.visitor.update({ where: { id }, data: { memberId: member.id } });
      return member;
    });
  }
}
