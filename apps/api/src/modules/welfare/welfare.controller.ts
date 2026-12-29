import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { pageMeta } from '@churchconnect/shared';
import { Equals, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { requireAny } from '../../common/access/access';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { Text } from '../../common/validation/fields';
import { WelfareStatus, WelfareType } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, Public, RequirePermissions } from '../auth/guards';
import { VisitorsService } from '../visitors/visitors.service';
import { WelfareService } from './welfare.service';

export class WelfareDto {
  @IsEnum(WelfareType, { message: 'Choose the kind of help' }) type: WelfareType;
  @Text('your name', 100) contactName: string;
  @Text('a phone number', 30) contactPhone: string;
  @Text('what you need', 2000) details: string;
}

class PublicWelfareDto extends WelfareDto {
  @Equals(true, { message: 'Tick the box so we may contact you' }) consent: boolean;
}

export class WelfareQueryDto extends PaginationQueryDto {
  @IsOptional() @IsEnum(WelfareStatus) status?: WelfareStatus;
}

export class WelfareStatusDto {
  @IsEnum(WelfareStatus) status: WelfareStatus;
}

export class OfficerDto {
  @IsUUID(undefined, { message: 'Choose an officer' }) userId: string;
}

export class NoteDto {
  @Text('a note', 2000) note: string;
}

const RECEIVED = 'Your request has been received.';

@ApiTags('welfare')
@Controller('welfare')
export class WelfareController {
  constructor(
    private readonly welfare: WelfareService,
    private readonly visitors: VisitorsService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('public')
  async createPublic(@Body() dto: PublicWelfareDto) {
    const church = await this.visitors.publicChurch();
    await this.welfare.create(church.id, null, dto);
    return new Result(null, RECEIVED);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  async create(@Auth() auth: CurrentAuth, @Body() dto: WelfareDto) {
    await this.welfare.create(auth.churchId, auth.id, dto);
    return new Result(null, RECEIVED);
  }

  @Get('mine')
  mine(@Auth() auth: CurrentAuth) {
    return this.welfare.mine(auth);
  }

  @Get('summary')
  summary(@Auth() auth: CurrentAuth) {
    requireAny(auth, 'welfare.manage', 'welfare.approve');
    return this.welfare.summary(auth);
  }

  @RequirePermissions('welfare.approve')
  @Get('officers')
  officers(@Auth() auth: CurrentAuth) {
    return this.welfare.officers(auth.churchId);
  }

  @Get()
  async list(@Auth() auth: CurrentAuth, @Query() query: WelfareQueryDto) {
    requireAny(auth, 'welfare.manage', 'welfare.approve');
    const { items, total } = await this.welfare.list(auth, query);
    return new Result(items, 'Requests retrieved.', pageMeta(query.page, query.limit, total));
  }

  @Get(':id')
  get(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.welfare.get(auth, id);
  }

  @RequirePermissions('welfare.approve')
  @HttpCode(200)
  @Post(':id/assign')
  async assign(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: OfficerDto,
  ) {
    await this.welfare.assign(auth, id, dto.userId);
    return new Result(null, 'Officer assigned.');
  }

  @HttpCode(200)
  @Post(':id/status')
  async status(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WelfareStatusDto,
  ) {
    await this.welfare.setStatus(auth, id, dto.status);
    return new Result(null, 'Status updated.');
  }

  @Post(':id/notes')
  async note(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: NoteDto,
  ) {
    await this.welfare.addNote(auth, id, dto.note);
    return new Result(null, 'Note saved.');
  }

  @HttpCode(200)
  @Post(':id/withdraw')
  async withdraw(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.welfare.withdraw(auth, id);
    return new Result(null, 'Request withdrawn.');
  }
}
