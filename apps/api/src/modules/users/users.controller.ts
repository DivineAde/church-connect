import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { pageMeta, ROLES, type Role } from '@churchconnect/shared';
import { ArrayNotEmpty, ArrayUnique, IsArray, IsBoolean, IsEmail, IsIn } from 'class-validator';
import { Text } from '../../common/validation/fields';
import { Result } from '../../common/interceptors/response.interceptor';
import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';
import { UsersService } from './users.service';

export class SetRolesDto {
  @IsArray()
  @ArrayNotEmpty({ message: 'Choose at least one role' })
  @ArrayUnique()
  @IsIn(ROLES, { each: true })
  roles: Role[];
}

export class InviteDto extends SetRolesDto {
  @Text('a name', 100) name: string;
  @IsEmail({}, { message: 'Enter a valid email address' }) email: string;
}

export class ActiveDto {
  @IsBoolean() active: boolean;
}

@ApiTags('users')
@RequirePermissions('users.manage')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async list(@Auth() auth: CurrentAuth, @Query() query: PaginationQueryDto) {
    const { items, total } = await this.users.list(auth.churchId, query);
    return new Result(items, 'Users retrieved.', pageMeta(query.page, query.limit, total));
  }

  @Post()
  async invite(@Auth() auth: CurrentAuth, @Body() dto: InviteDto) {
    await this.users.invite(auth, dto);
    return new Result(null, 'Invitation sent.');
  }

  @HttpCode(200)
  @Post(':id/active')
  async active(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActiveDto,
  ) {
    await this.users.setActive(auth, id, dto.active);
    return new Result(null, dto.active ? 'Account activated.' : 'Account deactivated.');
  }

  @HttpCode(200)
  @Post(':id/revoke-sessions')
  async revoke(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.users.revokeSessions(auth, id);
    return new Result(null, 'Signed out on every device.');
  }

  @Get(':id/activity')
  activity(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.users.activity(auth, id);
  }

  @Put(':id/roles')
  async setRoles(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetRolesDto,
  ) {
    await this.users.setRoles(auth, id, dto.roles);
    return new Result(null, 'Roles updated.');
  }
}
