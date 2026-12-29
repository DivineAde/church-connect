import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { pageMeta } from '@churchconnect/shared';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';

@ApiTags('audit')
@Controller('audit')
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @RequirePermissions('settings.manage')
  @Get()
  async list(@Auth() auth: CurrentAuth, @Query() query: PaginationQueryDto) {
    // Who used pastoral or welfare services is confidential, even from administrators.
    const hidden = auth.roles.includes('SUPER_ADMIN')
      ? []
      : ['prayer.', 'counselling.', 'welfare.'];
    const where: Prisma.AuditLogWhereInput = {
      churchId: auth.churchId,
      NOT: hidden.map((p) => ({ action: { startsWith: p } })),
      ...(query.search && { action: { contains: query.search, mode: 'insensitive' } }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    const users = await this.prisma.user.findMany({
      where: { id: { in: rows.flatMap((r) => (r.actorId ? [r.actorId] : [])) } },
      select: { id: true, name: true },
    });
    return new Result(
      rows.map((r) => ({
        id: r.id,
        action: r.action,
        at: r.createdAt,
        by: users.find((u) => u.id === r.actorId)?.name ?? null,
      })),
      'Audit log retrieved.',
      pageMeta(query.page, query.limit, total),
    );
  }
}
