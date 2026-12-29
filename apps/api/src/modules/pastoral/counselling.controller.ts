import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { pageMeta } from '@churchconnect/shared';
import { IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { requireAny } from '../../common/access/access';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { OptionalDate, OptionalText, Text } from '../../common/validation/fields';
import {
  CounsellingCategory,
  CounsellingMode,
  CounsellingStatus,
} from '../../generated/prisma/client';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';
import { CounsellingService } from './counselling.service';

export class PreferredDto {
  @IsDateString({}, { message: 'Choose a date and time' }) preferredAt: string;
  @OptionalDate() alternativeAt?: string | null;
}

export class CounsellingDto extends PreferredDto {
  @IsEnum(CounsellingCategory, { message: 'Choose a category' }) category: CounsellingCategory;
  @IsEnum(CounsellingMode, { message: 'Choose how to meet' }) mode: CounsellingMode;
  @Text('a short reason', 2000) reason: string;
}

export class ScheduleDto {
  @IsDateString({}, { message: 'Choose a date and time' }) startsAt: string;
  @OptionalText(200) venue?: string | null;
}

export class CounsellorDto {
  @IsUUID(undefined, { message: 'Choose a counsellor' }) userId: string;
}

export class CounsellingQueryDto extends PaginationQueryDto {
  @IsOptional() @IsEnum(CounsellingStatus) status?: CounsellingStatus;
}

@ApiTags('counselling')
@Controller('counselling')
export class CounsellingController {
  constructor(private readonly counselling: CounsellingService) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  async create(@Auth() auth: CurrentAuth, @Body() dto: CounsellingDto) {
    await this.counselling.create(auth, dto);
    return new Result(null, 'Your request has been sent.');
  }

  @Get('mine')
  mine(@Auth() auth: CurrentAuth) {
    return this.counselling.mine(auth);
  }

  @RequirePermissions('counselling.manage')
  @Get('summary')
  summary(@Auth() auth: CurrentAuth) {
    return this.counselling.summary(auth);
  }

  @RequirePermissions('counselling.assign')
  @Get('counsellors')
  counsellors(@Auth() auth: CurrentAuth) {
    return this.counselling.counsellors(auth.churchId);
  }

  @Get()
  async list(@Auth() auth: CurrentAuth, @Query() query: CounsellingQueryDto) {
    requireAny(auth, 'counselling.manage', 'counselling.assign');
    const { items, total } = await this.counselling.list(auth, query);
    return new Result(items, 'Requests retrieved.', pageMeta(query.page, query.limit, total));
  }

  @Get(':id')
  get(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.counselling.get(auth, id);
  }

  @RequirePermissions('counselling.assign')
  @HttpCode(200)
  @Post(':id/assign')
  async assign(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CounsellorDto,
  ) {
    await this.counselling.assign(auth, id, dto.userId);
    return new Result(null, 'Counsellor assigned.');
  }

  @HttpCode(200)
  @Post(':id/schedule')
  async schedule(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ScheduleDto,
  ) {
    await this.counselling.schedule(auth, id, dto);
    return new Result(null, 'Appointment saved.');
  }

  @HttpCode(200)
  @Post(':id/accept')
  async accept(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.counselling.accept(auth, id);
    return new Result(null, 'Appointment confirmed.');
  }

  @HttpCode(200)
  @Post(':id/reschedule')
  async reschedule(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PreferredDto,
  ) {
    await this.counselling.reschedule(auth, id, dto);
    return new Result(null, 'New time requested.');
  }

  @HttpCode(200)
  @Post(':id/decline')
  async decline(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.counselling.decline(auth, id);
    return new Result(null, 'Request declined.');
  }

  @HttpCode(200)
  @Post(':id/cancel')
  async cancel(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.counselling.cancel(auth, id);
    return new Result(null, 'Cancelled.');
  }

  @HttpCode(200)
  @Post(':id/complete')
  async complete(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.counselling.complete(auth, id);
    return new Result(null, 'Marked as completed.');
  }
}
