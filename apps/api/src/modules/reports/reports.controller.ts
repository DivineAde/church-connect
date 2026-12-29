import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsUUID, IsOptional } from 'class-validator';
import { OptionalDate } from '../../common/validation/fields';
import { Auth, type CurrentAuth, RequirePermissions } from '../auth/guards';
import { ReportsService } from './reports.service';

export class ReportQueryDto {
  @OptionalDate() from?: string | null;
  @OptionalDate() to?: string | null;
  @IsOptional() @IsUUID() departmentId?: string;
  @IsOptional() @IsUUID() eventId?: string;
}

@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @RequirePermissions('reports.read')
  @Get('overview')
  overview(@Auth() auth: CurrentAuth, @Query() query: ReportQueryDto) {
    return this.reports.overview(auth, query);
  }
}
