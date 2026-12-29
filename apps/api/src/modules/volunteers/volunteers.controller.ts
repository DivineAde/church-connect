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
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Result } from '../../common/interceptors/response.interceptor';
import { OptionalText, Text } from '../../common/validation/fields';
import { VolunteerStatus } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';
import { VolunteersService } from './volunteers.service';

export class ProfileDto {
  @Text('a phone number', 30) phone: string;
  @Text('your skills', 500) skills: string;
  @OptionalText(500) interests?: string | null;
  @Text('when you are available', 300) availability: string;
}

export class OpportunityDto {
  @Text('a title', 120) title: string;
  @Text('a description', 2000) description: string;
  @Text('a location', 150) location: string;
  @IsDateString({}, { message: 'Choose a start time' }) startsAt: string;
  @IsDateString({}, { message: 'Choose an end time' }) endsAt: string;
  @IsOptional() @IsInt() @Min(1) @Max(1000) places?: number | null;
  @OptionalText(36) departmentId?: string | null;
}

export class VolunteerStatusDto {
  @IsEnum(VolunteerStatus) status: VolunteerStatus;
}

export class VolunteerQueryDto {
  @IsOptional() @IsEnum(VolunteerStatus) status?: VolunteerStatus;
}

export class WhenDto {
  @IsOptional() @IsIn(['upcoming', 'past']) when?: 'upcoming' | 'past';
}

export class ScheduleVolunteerDto {
  @IsUUID(undefined, { message: 'Choose a volunteer' }) userId: string;
}

export class ShiftAttendanceDto {
  @IsBoolean() attended: boolean;
  @IsOptional() @IsNumber() @Min(0.25) @Max(24) hours?: number | null;
}

@ApiTags('volunteers')
@Controller('volunteers')
export class VolunteersController {
  constructor(private readonly volunteers: VolunteersService) {}

  @Get('me')
  me(@Auth() auth: CurrentAuth) {
    return this.volunteers.me(auth);
  }

  @HttpCode(200)
  @Post('me')
  async register(@Auth() auth: CurrentAuth, @Body() dto: ProfileDto) {
    await this.volunteers.register(auth, dto);
    return new Result(null, 'Your volunteer details are saved.');
  }

  @RequirePermissions('volunteers.manage')
  @Get()
  profiles(@Auth() auth: CurrentAuth, @Query() query: VolunteerQueryDto) {
    return this.volunteers.profiles(auth.churchId, query.status);
  }

  @RequirePermissions('volunteers.manage')
  @Get('report')
  report(@Auth() auth: CurrentAuth) {
    return this.volunteers.report(auth.churchId);
  }

  @Get('opportunities')
  opportunities(@Auth() auth: CurrentAuth, @Query() query: WhenDto) {
    return this.volunteers.opportunities(auth, query.when ?? 'upcoming');
  }

  @Post('opportunities')
  async create(@Auth() auth: CurrentAuth, @Body() dto: OpportunityDto) {
    await this.volunteers.create(auth, dto);
    return new Result(null, 'Opportunity added.');
  }

  @Patch('opportunities/:id')
  async update(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: OpportunityDto,
  ) {
    await this.volunteers.update(auth, id, dto);
    return new Result(null, 'Opportunity updated.');
  }

  @HttpCode(200)
  @Post('opportunities/:id/cancel')
  async cancel(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.volunteers.cancel(auth, id);
    return new Result(null, 'Opportunity cancelled.');
  }

  @Post('opportunities/:id/signup')
  async signUp(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.volunteers.signUp(auth, id);
    return new Result(null, 'You are signed up.');
  }

  @Delete('opportunities/:id/signup')
  async leave(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.volunteers.leave(auth, id);
    return new Result(null, 'You have left this shift.');
  }

  @Get('opportunities/:id/shifts')
  roster(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.volunteers.roster(auth, id);
  }

  @Post('opportunities/:id/shifts')
  async assign(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ScheduleVolunteerDto,
  ) {
    await this.volunteers.assign(auth, id, dto.userId);
    return new Result(null, 'Volunteer scheduled.');
  }

  @HttpCode(200)
  @Post('shifts/:id/attendance')
  async attendance(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ShiftAttendanceDto,
  ) {
    await this.volunteers.attendance(auth, id, dto.attended, dto.hours);
    return new Result(null, 'Attendance saved.');
  }

  @RequirePermissions('volunteers.manage')
  @HttpCode(200)
  @Post(':userId/status')
  async status(
    @Auth() auth: CurrentAuth,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: VolunteerStatusDto,
  ) {
    await this.volunteers.setStatus(auth, userId, dto.status);
    return new Result(null, 'Volunteer updated.');
  }
}
