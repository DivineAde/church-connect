import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { pageMeta } from '@churchconnect/shared';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { OptionalText, Text } from '../../common/validation/fields';
import { SessionKind } from '../../generated/prisma/client';
import { Auth, type CurrentAuth } from '../auth/guards';
import { AttendanceService } from './attendance.service';

export class SessionDto {
  @Text('a title', 120) title: string;
  @IsEnum(SessionKind) kind: SessionKind;
  @IsDateString({}, { message: 'Enter the start date and time' }) startsAt: string;
  @OptionalText(36) departmentId?: string | null;
  @OptionalText(36) eventId?: string | null;
}
export class CheckInDto {
  @IsOptional() @IsUUID() memberId?: string;
  @IsOptional() @IsUUID() visitorId?: string;
}
class CodeDto {
  @IsString() @MaxLength(100) code: string;
}

@ApiTags('attendance')
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('mine')
  mine(@Auth() auth: CurrentAuth) {
    return this.attendance.mine(auth);
  }

  @Get('sessions')
  async sessions(@Auth() auth: CurrentAuth, @Query() query: PaginationQueryDto) {
    const { items, total } = await this.attendance.sessions(auth, query.page, query.limit);
    return new Result(items, 'Sessions retrieved.', pageMeta(query.page, query.limit, total));
  }

  @Post('sessions')
  async create(@Auth() auth: CurrentAuth, @Body() dto: SessionDto) {
    const session = await this.attendance.create(auth, dto);
    return new Result({ id: session.id }, 'Session opened.');
  }

  @Get('sessions/:id')
  session(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.attendance.session(auth, id);
  }

  @Post('sessions/:id/records')
  async checkIn(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CheckInDto,
  ) {
    await this.attendance.checkIn(auth, id, dto);
    return new Result(null, 'Marked present.');
  }

  @Delete('sessions/:id/records/:recordId')
  async correct(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
  ) {
    await this.attendance.correct(auth, id, recordId);
    return new Result(null, 'Record removed.');
  }

  @HttpCode(200)
  @Post('check-in')
  async selfCheckIn(@Auth() auth: CurrentAuth, @Body() dto: CodeDto) {
    const title = await this.attendance.selfCheckIn(auth, dto.code);
    return new Result({ title }, `You are checked in to ${title}.`);
  }
}
