import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { pageMeta } from '@churchconnect/shared';
import { Equals, IsBoolean, IsEnum, IsIn, IsOptional, IsUUID } from 'class-validator';
import { requireAny } from '../../common/access/access';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { OptionalDate, OptionalEmail, OptionalText, Text } from '../../common/validation/fields';
import { ContactMethod, VisitorStatus } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, Public, RequirePermissions } from '../auth/guards';
import { VisitorsService } from './visitors.service';

export class VisitorQueryDto extends PaginationQueryDto {
  @IsOptional() @IsEnum(VisitorStatus) status?: VisitorStatus;
}

export class VisitorDto {
  @Text('a first name', 80) firstName: string;
  @Text('a last name', 80) lastName: string;
  @OptionalText(30) phone?: string | null;
  @OptionalEmail() email?: string | null;
  @OptionalDate() firstVisit?: string | null;
  @OptionalText(100) service?: string | null;
  @IsBoolean() consent: boolean;
}

class PublicVisitorDto extends VisitorDto {
  @Equals(true, { message: 'Tick the box so we may contact you' })
  declare consent: boolean;
}

export class AssignDto {
  @IsUUID() userId: string;
}

export class FollowUpDto {
  @IsEnum(ContactMethod) method: ContactMethod;
  @Text('a note', 1000) note: string;
  // Conversion has its own endpoint.
  @IsIn(['CONTACT_PENDING', 'CONTACTED', 'FOLLOW_UP_SCHEDULED', 'INTERESTED', 'CLOSED'])
  status: VisitorStatus;
  @OptionalDate() nextFollowUpAt?: string | null;
}

@ApiTags('visitors')
@Controller('visitors')
export class VisitorsController {
  constructor(private readonly visitors: VisitorsService) {}

  @Public()
  @Get('church')
  church() {
    return this.visitors.publicChurch().then(({ name }) => ({ name }));
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: PublicVisitorDto) {
    const church = await this.visitors.publicChurch();
    await this.visitors.create(church.id, { ...dto, firstVisit: null });
    return new Result(null, 'Thank you. Someone from the church will be in touch.');
  }

  @RequirePermissions('visitors.create')
  @Post()
  async create(@Auth() auth: CurrentAuth, @Body() dto: VisitorDto) {
    await this.visitors.create(auth.churchId, dto);
    return new Result(null, 'Visitor registered.');
  }

  @Get()
  async list(@Auth() auth: CurrentAuth, @Query() query: VisitorQueryDto) {
    const { items, total } = await this.visitors.list(auth, query);
    return new Result(items, 'Visitors retrieved.', pageMeta(query.page, query.limit, total));
  }

  @RequirePermissions('visitors.manage')
  @Get('officers')
  officers(@Auth() auth: CurrentAuth) {
    return this.visitors.officers(auth.churchId);
  }

  @Get(':id')
  get(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.visitors.get(auth, id);
  }

  @RequirePermissions('visitors.manage')
  @HttpCode(200)
  @Post(':id/assign')
  async assign(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignDto,
  ) {
    await this.visitors.assign(auth, id, dto);
    return new Result(null, 'Officer assigned.');
  }

  @Post(':id/follow-ups')
  async followUp(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FollowUpDto,
  ) {
    requireAny(auth, 'visitors.manage', 'visitors.follow_up');
    await this.visitors.addFollowUp(auth, id, dto);
    return new Result(null, 'Follow-up saved.');
  }

  @RequirePermissions('visitors.manage', 'members.create')
  @Post(':id/convert')
  async convert(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    const member = await this.visitors.convert(auth, id);
    return new Result({ memberId: member.id }, 'Visitor added to members as pending.');
  }
}
