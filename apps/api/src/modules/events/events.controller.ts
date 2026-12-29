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
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Result } from '../../common/interceptors/response.interceptor';
import { Text } from '../../common/validation/fields';
import { EventCategory } from '../../generated/prisma/client';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';
import { EventsService } from './events.service';

export class EventDto {
  @Text('a title', 120) title: string;
  @Text('a description', 3000) description: string;
  @IsEnum(EventCategory) category: EventCategory;
  @Text('a location', 200) location: string;
  @IsDateString({}, { message: 'Enter the start date and time' }) startsAt: string;
  @IsDateString({}, { message: 'Enter the end date and time' }) endsAt: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100000) capacity?: number | null;
}
class EventQuery {
  @IsOptional() @IsIn(['upcoming', 'past']) when?: string;
}

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  list(@Auth() auth: CurrentAuth, @Query() query: EventQuery) {
    return this.events.list(auth, query.when === 'past');
  }

  @RequirePermissions('events.manage')
  @Post()
  async create(@Auth() auth: CurrentAuth, @Body() dto: EventDto) {
    await this.events.create(auth, dto);
    return new Result(null, 'Event saved as a draft.');
  }

  @RequirePermissions('events.manage')
  @Patch(':id')
  async update(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EventDto,
  ) {
    await this.events.update(auth, id, dto);
    return new Result(null, 'Event updated.');
  }

  @RequirePermissions('events.manage')
  @HttpCode(200)
  @Post(':id/publish')
  async publish(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.events.setPublished(auth, id, true);
    return new Result(null, 'Event published.');
  }

  @RequirePermissions('events.manage')
  @HttpCode(200)
  @Post(':id/unpublish')
  async unpublish(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.events.setPublished(auth, id, false);
    return new Result(null, 'Event moved back to draft.');
  }

  @RequirePermissions('events.manage')
  @HttpCode(200)
  @Post(':id/cancel')
  async cancel(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.events.cancel(auth, id);
    return new Result(null, 'Event cancelled.');
  }

  @RequirePermissions('events.manage')
  @Get(':id/registrations')
  registrations(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.registrations(auth, id);
  }

  @Post(':id/register')
  async register(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.events.register(auth, id);
    return new Result(null, 'You are registered.');
  }

  @Delete(':id/register')
  async unregister(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.events.unregister(auth, id);
    return new Result(null, 'Registration cancelled.');
  }
}
