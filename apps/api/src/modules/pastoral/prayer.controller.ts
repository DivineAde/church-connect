import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { pageMeta } from '@churchconnect/shared';
import { IsBoolean, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { OptionalText, Text } from '../../common/validation/fields';
import { PrayerCategory, PrayerStatus } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, Public, RequirePermissions } from '../auth/guards';
import { VisitorsService } from '../visitors/visitors.service';
import { PrayerService } from './prayer.service';

export class PrayerDto {
  @Text('a title', 120) title: string;
  @Text('your prayer request', 3000) description: string;
  @IsEnum(PrayerCategory, { message: 'Choose a category' }) category: PrayerCategory;
  @IsOptional() @IsBoolean() anonymous?: boolean;
  @IsOptional() @IsBoolean() shareWithTeam?: boolean;
  @OptionalText(80) contactName?: string | null;
  @OptionalText(100) contactDetail?: string | null;
}

export class PrayerQueryDto extends PaginationQueryDto {
  @IsOptional() @IsEnum(PrayerStatus) status?: PrayerStatus;
}

export class PrayerStatusDto {
  @IsEnum(PrayerStatus) status: PrayerStatus;
}

export class PrayerAssignDto {
  @IsUUID(undefined, { message: 'Choose a person' }) userId: string;
}

const RECEIVED = 'Your prayer request has been received.';

@ApiTags('prayer requests')
@Controller('prayer-requests')
export class PrayerController {
  constructor(
    private readonly prayer: PrayerService,
    private readonly visitors: VisitorsService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('public')
  async createPublic(@Body() dto: PrayerDto) {
    const church = await this.visitors.publicChurch();
    await this.prayer.create(church.id, null, dto);
    return new Result(null, RECEIVED);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  async create(@Auth() auth: CurrentAuth, @Body() dto: PrayerDto) {
    await this.prayer.create(auth.churchId, auth.id, dto);
    return new Result(null, RECEIVED);
  }

  @Get('mine')
  mine(@Auth() auth: CurrentAuth) {
    return this.prayer.mine(auth);
  }

  @RequirePermissions('prayer_requests.read')
  @Get('summary')
  summary(@Auth() auth: CurrentAuth) {
    return this.prayer.summary(auth);
  }

  @RequirePermissions('prayer_requests.assign')
  @Get('team')
  team(@Auth() auth: CurrentAuth) {
    return this.prayer.team(auth.churchId);
  }

  @RequirePermissions('prayer_requests.read')
  @Get()
  async list(@Auth() auth: CurrentAuth, @Query() query: PrayerQueryDto) {
    const { items, total } = await this.prayer.list(auth, query);
    return new Result(
      items,
      'Prayer requests retrieved.',
      pageMeta(query.page, query.limit, total),
    );
  }

  @Get(':id')
  get(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.prayer.get(auth, id);
  }

  @RequirePermissions('prayer_requests.read')
  @HttpCode(200)
  @Post(':id/status')
  async status(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PrayerStatusDto,
  ) {
    await this.prayer.setStatus(auth, id, dto.status);
    return new Result(null, 'Status updated.');
  }

  @RequirePermissions('prayer_requests.assign')
  @HttpCode(200)
  @Post(':id/assign')
  async assign(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PrayerAssignDto,
  ) {
    await this.prayer.assign(auth, id, dto.userId);
    return new Result(null, 'Assigned.');
  }
}
