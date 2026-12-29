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
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { Result } from '../../common/interceptors/response.interceptor';
import { OptionalDate, OptionalText, Text } from '../../common/validation/fields';
import { Auth, type CurrentAuth } from '../auth/guards';
import { AnnouncementsService } from './announcements.service';

export class AnnouncementDto {
  @Text('a title', 120) title: string;
  @Text('a message', 3000) body: string;
  @OptionalText(36) departmentId?: string | null;
  @IsOptional() @IsBoolean() publishNow?: boolean;
  @OptionalDate() publishAt?: string | null;
  @OptionalDate() expiresAt?: string | null;
  @IsOptional() @IsBoolean() sendEmail?: boolean;
  @IsOptional() @IsBoolean() isPublic?: boolean;
}

@ApiTags('announcements')
@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Get()
  list(@Auth() auth: CurrentAuth) {
    return this.announcements.list(auth);
  }

  @Post()
  async create(@Auth() auth: CurrentAuth, @Body() dto: AnnouncementDto) {
    await this.announcements.create(auth, dto);
    return new Result(null, 'Announcement saved.');
  }

  @Patch(':id')
  async update(
    @Auth() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AnnouncementDto,
  ) {
    await this.announcements.update(auth, id, dto);
    return new Result(null, 'Announcement updated.');
  }

  @Delete(':id')
  async remove(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.announcements.remove(auth, id);
    return new Result(null, 'Announcement deleted.');
  }

  @HttpCode(200)
  @Post(':id/read')
  async read(@Auth() auth: CurrentAuth, @Param('id', ParseUUIDPipe) id: string) {
    await this.announcements.markRead(auth, id);
    return new Result(null, 'Marked as read.');
  }
}
