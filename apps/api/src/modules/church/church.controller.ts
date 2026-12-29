import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { IsEnum, IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { Result } from '../../common/interceptors/response.interceptor';
import { OptionalEmail, OptionalText, Text } from '../../common/validation/fields';
import type { Env } from '../../config/env';
import { PrismaService } from '../../database/prisma.service';
import { ContentKind } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, Public, RequirePermissions } from '../auth/guards';
import { StorageService } from '../files/storage';
import { VisitorsService } from '../visitors/visitors.service';

/** White text must stay readable on the accent: contrast of at least 4.5 to 1. */
export function readableOnWhite(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5;
}

export class SettingsDto {
  @Text('the church name', 120) name: string;
  @OptionalEmail() email?: string | null;
  @OptionalText(30) phone?: string | null;
  @OptionalText(300) address?: string | null;
  @OptionalText(600) welcome?: string | null;
  @OptionalText(4000) about?: string | null;
  @IsOptional()
  @Matches(/^(#[0-9a-fA-F]{6})?$/, { message: 'Use a colour like #0d57a8' })
  accent?: string | null;
}

export class ContentDto {
  @IsEnum(ContentKind, { message: 'Choose a section' }) kind: ContentKind;
  @Text('a title', 150) title: string;
  @OptionalText(150) subtitle?: string | null;
  @OptionalText(2000) body?: string | null;
  // Only web links: a "javascript:" address must never reach a public page.
  @IsOptional()
  @Matches(/^(https?:\/\/\S+)?$/, { message: 'Start the link with https://' })
  url?: string | null;
  @IsOptional() @IsInt() @Min(0) @Max(999) position?: number | null;
}

@ApiTags('church')
@Controller()
export class ChurchController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly visitors: VisitorsService,
    private readonly storage: StorageService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private async profile(churchId: string) {
    const church = await this.prisma.church.findUniqueOrThrow({
      where: { id: churchId },
      include: { settings: true },
    });
    const logo = await this.prisma.fileAsset.findFirst({
      where: { purpose: 'CHURCH_LOGO', ownerId: churchId },
    });
    const s = church.settings;
    return {
      id: church.id,
      name: church.name,
      email: s?.email ?? null,
      phone: s?.phone ?? null,
      address: s?.address ?? null,
      welcome: s?.welcome ?? null,
      about: s?.about ?? null,
      accent: s?.accent ?? null,
      timezone: s?.timezone ?? 'Africa/Lagos',
      logoId: logo?.id ?? null,
    };
  }

  private content(churchId: string) {
    return this.prisma.contentItem.findMany({
      where: { churchId },
      orderBy: [{ kind: 'asc' }, { position: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        kind: true,
        title: true,
        subtitle: true,
        body: true,
        url: true,
        position: true,
      },
    });
  }

  /** Everything the public website shows, and nothing else. */
  @Public()
  @SkipThrottle()
  @Get('public/church')
  async publicChurch() {
    const { id } = await this.visitors.publicChurch();
    const now = new Date();
    const [church, content, events, announcements] = await Promise.all([
      this.profile(id),
      this.content(id),
      this.prisma.event.findMany({
        where: { churchId: id, status: 'PUBLISHED', endsAt: { gte: now } },
        orderBy: { startsAt: 'asc' },
        take: 30,
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          location: true,
          startsAt: true,
          endsAt: true,
        },
      }),
      this.prisma.announcement.findMany({
        where: {
          churchId: id,
          isPublic: true,
          departmentId: null,
          publishAt: { lte: now },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        orderBy: { publishAt: 'desc' },
        take: 5,
        select: { id: true, title: true, body: true, publishAt: true },
      }),
    ]);
    const images = await this.prisma.fileAsset.findMany({
      where: { purpose: 'EVENT_IMAGE', ownerId: { in: events.map((e) => e.id) } },
    });
    return {
      church,
      content,
      announcements,
      events: events.map((e) => ({
        ...e,
        imageId: images.find((i) => i.ownerId === e.id)?.id ?? null,
      })),
    };
  }

  @RequirePermissions('settings.manage')
  @Get('settings')
  async settings(@Auth() auth: CurrentAuth) {
    return {
      church: await this.profile(auth.churchId),
      content: await this.content(auth.churchId),
      // Whether things are configured, never the secrets themselves.
      system: {
        email: this.config.get('SMTP_HOST', { infer: true })
          ? 'Sending through SMTP'
          : this.config.get('RESEND_API_KEY', { infer: true })
            ? 'Sending through Resend'
            : 'Not configured: emails are only printed in the server log',
        storage: this.storage.kind,
        welfareRetentionMonths:
          this.config.get('WELFARE_RETENTION_MONTHS', { infer: true }) ?? null,
      },
    };
  }

  @RequirePermissions('settings.manage')
  @HttpCode(200)
  @Post('settings')
  async save(@Auth() auth: CurrentAuth, @Body() dto: SettingsDto) {
    if (dto.accent && !readableOnWhite(dto.accent)) {
      throw new BadRequestException(
        'That colour is too light for white text. Choose a darker one.',
      );
    }
    const data = {
      email: dto.email ?? null,
      phone: dto.phone ?? null,
      address: dto.address ?? null,
      welcome: dto.welcome ?? null,
      about: dto.about ?? null,
      accent: dto.accent || null,
    };
    await this.prisma.$transaction([
      this.prisma.church.update({ where: { id: auth.churchId }, data: { name: dto.name } }),
      this.prisma.churchSettings.upsert({
        where: { churchId: auth.churchId },
        create: { churchId: auth.churchId, ...data },
        update: data,
      }),
      this.audit(auth, 'settings.updated'),
    ]);
    return new Result(null, 'Settings saved.');
  }

  private audit(auth: CurrentAuth, action: string, targetId?: string) {
    return this.prisma.auditLog.create({
      data: { churchId: auth.churchId, actorId: auth.id, action, targetId },
    });
  }

  private contentData(dto: ContentDto) {
    return {
      kind: dto.kind,
      title: dto.title,
      subtitle: dto.subtitle ?? null,
      body: dto.body ?? null,
      url: dto.url || null,
      position: dto.position ?? 0,
    };
  }

  @RequirePermissions('settings.manage')
  @Post('settings/content')
  async add(@Auth() auth: CurrentAuth, @Body() dto: ContentDto) {
    await this.prisma.contentItem.create({
      data: { churchId: auth.churchId, ...this.contentData(dto) },
    });
    await this.audit(auth, 'settings.content_added');
    return new Result(null, 'Added to the website.');
  }

  @RequirePermissions('settings.manage')
  @Patch('settings/content/:id')
  async edit(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ContentDto,
  ) {
    const changed = await this.prisma.contentItem.updateMany({
      where: { id, churchId: auth.churchId },
      data: this.contentData(dto),
    });
    if (!changed.count) throw new NotFoundException('That entry was not found.');
    await this.audit(auth, 'settings.content_changed', id);
    return new Result(null, 'Website updated.');
  }

  @RequirePermissions('settings.manage')
  @Delete('settings/content/:id')
  async remove(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    const changed = await this.prisma.contentItem.deleteMany({
      where: { id, churchId: auth.churchId },
    });
    if (!changed.count) throw new NotFoundException('That entry was not found.');
    await this.audit(auth, 'settings.content_removed', id);
    return new Result(null, 'Removed from the website.');
  }
}
