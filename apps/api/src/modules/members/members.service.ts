import { memberFor } from '../../common/access/access';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MemberStatus, type Prisma } from '../../generated/prisma/client';
import type { CurrentAuth } from '../auth/guards';
import { parseCsv, toCsv } from './csv';
import type { MemberDto, MemberQueryDto } from './members.controller';
import { toDate } from '../../common/validation/fields';

const HEADERS = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'gender',
  'address',
  'status',
  'joinedAt',
];
const MAX_IMPORT = 500;

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async mine(auth: CurrentAuth) {
    const member = await memberFor(this.prisma, auth);
    if (!member) return null;
    const { id, number, firstName, lastName, phone, address, gender, dateOfBirth, status } = member;
    return { id, number, firstName, lastName, phone, address, gender, dateOfBirth, status };
  }

  async updateMine(
    auth: CurrentAuth,
    dto: {
      phone?: string | null;
      address?: string | null;
      gender?: 'FEMALE' | 'MALE' | null;
      dateOfBirth?: string | null;
    },
  ) {
    const member = await memberFor(this.prisma, auth);
    if (!member) {
      throw new NotFoundException('Your account is not linked to a member record yet.');
    }
    await this.prisma.member.update({
      where: { id: member.id },
      data: {
        phone: dto.phone ?? null,
        address: dto.address ?? null,
        gender: dto.gender ?? null,
        dateOfBirth: toDate(dto.dateOfBirth) ?? null,
      },
    });
  }

  private where(churchId: string, q: MemberQueryDto): Prisma.MemberWhereInput {
    return {
      churchId,
      status: q.status ?? { not: 'ARCHIVED' },
      ...(q.search && {
        AND: q.search.split(/\s+/).map((term) => ({
          OR: (['firstName', 'lastName', 'email', 'phone', 'number'] as const).map((field) => ({
            [field]: { contains: term, mode: 'insensitive' as const },
          })),
        })),
      }),
    };
  }

  async list(churchId: string, q: MemberQueryDto) {
    const where = this.where(churchId, q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.member.findMany({
        where,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.member.count({ where }),
    ]);
    return { items, total };
  }

  /** Names only, for people who add attendance or department members. */
  lookup(churchId: string, search: string) {
    return this.prisma.member.findMany({
      where: this.where(churchId, { search } as MemberQueryDto),
      select: { id: true, firstName: true, lastName: true, number: true },
      orderBy: { lastName: 'asc' },
      take: 10,
    });
  }

  async get(churchId: string, id: string) {
    const member = await this.prisma.member.findFirst({
      where: { id, churchId },
      include: {
        history: { orderBy: { createdAt: 'desc' } },
        departments: { where: { leftAt: null }, include: { department: true } },
        attendance: { include: { session: true }, orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!member) throw new NotFoundException('That member was not found.');
    return member;
  }

  private async duplicate(churchId: string, dto: MemberDto, ignoreId?: string) {
    const matches: Prisma.MemberWhereInput[] = [];
    if (dto.email) matches.push({ email: dto.email });
    if (dto.phone) matches.push({ phone: dto.phone });
    matches.push({
      firstName: { equals: dto.firstName, mode: 'insensitive' },
      lastName: { equals: dto.lastName, mode: 'insensitive' },
    });
    return this.prisma.member.findFirst({
      where: { churchId, id: ignoreId ? { not: ignoreId } : undefined, OR: matches },
    });
  }

  /** Serialises number allocation for one church until the transaction ends. */
  async nextNumber(tx: Prisma.TransactionClient, churchId: string) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${churchId}))`;
    const last = await tx.member.findFirst({ where: { churchId }, orderBy: { number: 'desc' } });
    const next = last ? Number(last.number.slice(1)) + 1 : 1;
    return `M${String(next).padStart(5, '0')}`;
  }

  private data(dto: MemberDto) {
    const { allowDuplicate: _ignored, dateOfBirth, joinedAt, status, ...rest } = dto;
    return {
      ...rest,
      status: status ?? undefined,
      dateOfBirth: toDate(dateOfBirth),
      joinedAt: toDate(joinedAt),
    };
  }

  async create(auth: CurrentAuth, dto: MemberDto) {
    if (!dto.allowDuplicate) {
      const found = await this.duplicate(auth.churchId, dto);
      if (found) {
        throw new ConflictException(
          `This looks like ${found.firstName} ${found.lastName} (${found.number}). Tick "Save even if similar" to add anyway.`,
        );
      }
    }
    return this.prisma.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          ...this.data(dto),
          churchId: auth.churchId,
          number: await this.nextNumber(tx, auth.churchId),
        },
      });
      await tx.membershipHistory.create({
        data: { memberId: member.id, toStatus: member.status, actorId: auth.id },
      });
      return member;
    });
  }

  async update(auth: CurrentAuth, id: string, dto: MemberDto) {
    const current = await this.get(auth.churchId, id);
    return this.prisma.$transaction(async (tx) => {
      const member = await tx.member.update({ where: { id }, data: this.data(dto) });
      if (member.status !== current.status) {
        await tx.membershipHistory.create({
          data: {
            memberId: id,
            fromStatus: current.status,
            toStatus: member.status,
            actorId: auth.id,
          },
        });
      }
      return member;
    });
  }

  /** Members are archived, never erased, so attendance and history stay accurate. */
  async archive(auth: CurrentAuth, id: string) {
    const current = await this.get(auth.churchId, id);
    if (current.status === 'ARCHIVED') return;
    await this.prisma.$transaction([
      this.prisma.member.update({ where: { id }, data: { status: 'ARCHIVED' } }),
      this.prisma.membershipHistory.create({
        data: { memberId: id, fromStatus: current.status, toStatus: 'ARCHIVED', actorId: auth.id },
      }),
    ]);
  }

  async export(auth: CurrentAuth) {
    const members = await this.prisma.member.findMany({
      where: { churchId: auth.churchId },
      orderBy: { number: 'asc' },
    });
    await this.prisma.auditLog.create({
      data: { churchId: auth.churchId, actorId: auth.id, action: 'members.exported' },
    });
    return toCsv([
      ['number', ...HEADERS],
      ...members.map((m) => [
        m.number,
        m.firstName,
        m.lastName,
        m.email,
        m.phone,
        m.gender,
        m.address,
        m.status,
        m.joinedAt?.toISOString().slice(0, 10),
      ]),
    ]);
  }

  async import(auth: CurrentAuth, csv: string) {
    const [header = [], ...rows] = parseCsv(csv);
    const names = header.map((h) => h.trim().toLowerCase());
    const column = (name: string) => names.indexOf(name.toLowerCase());
    if (column('firstName') < 0 || column('lastName') < 0) {
      throw new BadRequestException(
        `The first row needs these column names: ${HEADERS.join(', ')}`,
      );
    }
    if (rows.length > MAX_IMPORT) {
      throw new BadRequestException(`Import up to ${MAX_IMPORT} members at a time.`);
    }

    let created = 0;
    const skipped: { row: number; reason: string }[] = [];
    for (const [index, cells] of rows.entries()) {
      const read = (name: string) => cells[column(name)]?.trim() || undefined;
      const firstName = read('firstName');
      const lastName = read('lastName');
      const status = read('status')?.toUpperCase();
      const joinedAt = read('joinedAt');
      const gender = read('gender')?.toUpperCase();
      try {
        if (!firstName || !lastName) throw new BadRequestException('Name is missing');
        if (status && !(status in MemberStatus)) throw new BadRequestException('Unknown status');
        if (joinedAt && !/^\d{4}-\d{2}-\d{2}$/.test(joinedAt)) {
          throw new BadRequestException('Write joinedAt as YYYY-MM-DD');
        }
        await this.create(auth, {
          firstName,
          lastName,
          email: read('email')?.toLowerCase(),
          phone: read('phone'),
          address: read('address'),
          gender: gender === 'MALE' || gender === 'FEMALE' ? gender : undefined,
          status: status as MemberStatus | undefined,
          joinedAt,
        });
        created++;
      } catch (error) {
        const reason =
          error instanceof BadRequestException
            ? error.message
            : error instanceof ConflictException
              ? 'Similar member already exists'
              : 'Could not be saved';
        skipped.push({ row: index + 2, reason });
      }
    }
    return { created, skipped };
  }
}
