import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { Result } from '../../common/interceptors/response.interceptor';
import { OptionalText, Text } from '../../common/validation/fields';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';
import { DepartmentsService } from './departments.service';

export class DepartmentDto {
  @Text('a name', 80) name: string;
  @OptionalText(500) description?: string | null;
}
export class MembershipDto {
  @IsUUID() memberId: string;
  @IsOptional() @IsBoolean() isLeader?: boolean;
}

@ApiTags('departments')
@Controller('departments')
export class DepartmentsController {
  constructor(private readonly departments: DepartmentsService) {}

  @Get()
  list(@Auth() auth: CurrentAuth) {
    return this.departments.list(auth);
  }

  @RequirePermissions('departments.manage')
  @Post()
  async create(@Auth() auth: CurrentAuth, @Body() dto: DepartmentDto) {
    await this.departments.create(auth, dto);
    return new Result(null, 'Department created.');
  }

  @RequirePermissions('departments.manage')
  @Patch(':id')
  async update(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DepartmentDto,
  ) {
    await this.departments.update(auth, id, dto);
    return new Result(null, 'Department updated.');
  }

  @Get(':id/members')
  members(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.departments.members(auth, id);
  }

  @Post(':id/members')
  async add(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MembershipDto,
  ) {
    await this.departments.addMember(auth, id, dto);
    return new Result(null, 'Department updated.');
  }

  @Delete(':id/members/:memberId')
  async remove(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ) {
    await this.departments.removeMember(auth, id, memberId);
    return new Result(null, 'Removed from the department.');
  }
}
