import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { pageMeta } from '@churchconnect/shared';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { requireAny } from '../../common/access/access';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { OptionalDate, OptionalEmail, OptionalText, Text } from '../../common/validation/fields';
import { Gender, MemberStatus } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';
import { MembersService } from './members.service';

export class MemberQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(MemberStatus)
  status?: MemberStatus;
}

export class MemberDto {
  @Text('a first name', 80) firstName: string;
  @Text('a last name', 80) lastName: string;
  @OptionalEmail() email?: string | null;
  @OptionalText(30) phone?: string | null;
  @IsOptional() @IsEnum(Gender) gender?: Gender | null;
  @OptionalDate() dateOfBirth?: string | null;
  @OptionalText(300) address?: string | null;
  @IsOptional() @IsEnum(MemberStatus) status?: MemberStatus;
  @OptionalDate() joinedAt?: string | null;
  @IsOptional() @IsBoolean() allowDuplicate?: boolean;
}

class ImportDto {
  @IsString()
  @MaxLength(90_000, { message: 'The file is too large. Split it and import in parts.' })
  csv: string;
}

/** What people may change about themselves. Name, email and status stay with administrators. */
export class OwnProfileDto {
  @OptionalText(30) phone?: string | null;
  @OptionalText(300) address?: string | null;
  @IsOptional() @IsEnum(Gender) gender?: Gender | null;
  @OptionalDate() dateOfBirth?: string | null;
}

@ApiTags('members')
@Controller('members')
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @RequirePermissions('members.read')
  @Get()
  async list(@Auth() auth: CurrentAuth, @Query() query: MemberQueryDto) {
    const { items, total } = await this.members.list(auth.churchId, query);
    return new Result(items, 'Members retrieved.', pageMeta(query.page, query.limit, total));
  }

  @Get('lookup')
  lookup(@Auth() auth: CurrentAuth, @Query() query: PaginationQueryDto) {
    requireAny(auth, 'members.read', 'attendance.create', 'departments.lead');
    return this.members.lookup(auth.churchId, query.search ?? '');
  }

  @RequirePermissions('members.read', 'members.update')
  @Get('export')
  async export(@Auth() auth: CurrentAuth) {
    return { csv: await this.members.export(auth) };
  }

  @RequirePermissions('members.create')
  @HttpCode(200)
  @Post('import')
  async import(@Auth() auth: CurrentAuth, @Body() dto: ImportDto) {
    const result = await this.members.import(auth, dto.csv);
    return new Result(result, `${result.created} members imported.`);
  }

  /** The signed-in person's own record. Null until an administrator has added them. */
  @Get('me')
  me(@Auth() auth: CurrentAuth) {
    return this.members.mine(auth);
  }

  @HttpCode(200)
  @Post('me')
  async updateMine(@Auth() auth: CurrentAuth, @Body() dto: OwnProfileDto) {
    await this.members.updateMine(auth, dto);
    return new Result(null, 'Profile saved.');
  }

  @RequirePermissions('members.read')
  @Get(':id')
  get(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.members.get(auth.churchId, id);
  }

  @RequirePermissions('members.create')
  @Post()
  async create(@Auth() auth: CurrentAuth, @Body() dto: MemberDto) {
    return new Result(await this.members.create(auth, dto), 'Member registered.');
  }

  @RequirePermissions('members.update')
  @Patch(':id')
  async update(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MemberDto,
  ) {
    return new Result(await this.members.update(auth, id, dto), 'Member updated.');
  }

  @RequirePermissions('members.delete')
  @Delete(':id')
  async archive(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.members.archive(auth, id);
    return new Result(null, 'Member archived.');
  }
}
