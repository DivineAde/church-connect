import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { pageMeta } from '@churchconnect/shared';
import { IsBoolean, IsEnum } from 'class-validator';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import { NotificationCategory } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';

export class PreferenceDto {
  @IsEnum(NotificationCategory) category: NotificationCategory;
  @IsBoolean() email: boolean;
}

/** Small enough that the controller talks to the database itself. */
@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Auth() auth: CurrentAuth, @Query() query: PaginationQueryDto) {
    const where = { userId: auth.id };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.notification.count({ where }),
    ]);
    return new Result(items, 'Notifications retrieved.', pageMeta(query.page, query.limit, total));
  }

  @Get('unread')
  async unread(@Auth() auth: CurrentAuth) {
    const count = await this.prisma.notification.count({
      where: { userId: auth.id, readAt: null },
    });
    return { count };
  }

  @HttpCode(200)
  @Post('read-all')
  async readAll(@Auth() auth: CurrentAuth) {
    await this.prisma.notification.updateMany({
      where: { userId: auth.id, readAt: null },
      data: { readAt: new Date() },
    });
    return new Result(null, 'All marked as read.');
  }

  @HttpCode(200)
  @Post(':id/read')
  async read(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    const changed = await this.prisma.notification.updateMany({
      where: { id, userId: auth.id },
      data: { readAt: new Date() },
    });
    if (!changed.count) throw new NotFoundException('That notification was not found.');
    return new Result(null, 'Marked as read.');
  }

  @Get('preferences')
  async preferences(@Auth() auth: CurrentAuth) {
    const saved = await this.prisma.notificationPreference.findMany({
      where: { userId: auth.id },
    });
    return Object.values(NotificationCategory).map((category) => ({
      category,
      email: saved.find((s) => s.category === category)?.email ?? true,
    }));
  }

  @HttpCode(200)
  @Post('preferences')
  async setPreference(@Auth() auth: CurrentAuth, @Body() dto: PreferenceDto) {
    await this.prisma.notificationPreference.upsert({
      where: { userId_category: { userId: auth.id, category: dto.category } },
      create: { userId: auth.id, ...dto },
      update: { email: dto.email },
    });
    return new Result(null, 'Preference saved.');
  }

  /** Delivery status only: message bodies can hold single-use links and are never returned. */
  @RequirePermissions('settings.manage')
  @Get('deliveries')
  async deliveries(@Auth() auth: CurrentAuth, @Query() query: PaginationQueryDto) {
    const where = { to: { in: await this.addresses(auth.churchId) } };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.emailDelivery.findMany({
        where,
        select: {
          id: true,
          to: true,
          subject: true,
          status: true,
          attempts: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.emailDelivery.count({ where }),
    ]);
    return new Result(items, 'Deliveries retrieved.', pageMeta(query.page, query.limit, total));
  }

  @RequirePermissions('settings.manage')
  @HttpCode(200)
  @Post('deliveries/:id/retry')
  async retry(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    const changed = await this.prisma.emailDelivery.updateMany({
      where: { id, status: 'FAILED', to: { in: await this.addresses(auth.churchId) } },
      data: { status: 'PENDING', attempts: 0, nextAttemptAt: new Date() },
    });
    if (!changed.count) throw new NotFoundException('No failed email with that reference.');
    return new Result(null, 'The email will be sent again.');
  }

  private async addresses(churchId: string) {
    const users = await this.prisma.user.findMany({ where: { churchId }, select: { email: true } });
    return users.map((u) => u.email);
  }
}
