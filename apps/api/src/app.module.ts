import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { LoggingModule } from './common/logging/logging.module';
import { type Env, validateEnv } from './config/env';
import { DatabaseModule } from './database/database.module';
import { ClientThrottlerGuard } from './common/client-throttler.guard';
import { HealthController } from './health/health.controller';
import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
import { CookieService } from './modules/auth/cookies';
import { AuthGuard, CsrfGuard } from './modules/auth/guards';
import { MembersController } from './modules/members/members.controller';
import { MembersService } from './modules/members/members.service';
import { VisitorsController } from './modules/visitors/visitors.controller';
import { VisitorsService } from './modules/visitors/visitors.service';
import { DepartmentsController } from './modules/departments/departments.controller';
import { DepartmentsService } from './modules/departments/departments.service';
import { AttendanceController } from './modules/attendance/attendance.controller';
import { AttendanceService } from './modules/attendance/attendance.service';
import { EventsController } from './modules/events/events.controller';
import { EventsService } from './modules/events/events.service';
import { AnnouncementsController } from './modules/announcements/announcements.controller';
import { AnnouncementsService } from './modules/announcements/announcements.service';
import { CounsellingController } from './modules/pastoral/counselling.controller';
import { CounsellingService } from './modules/pastoral/counselling.service';
import { PrayerController } from './modules/pastoral/prayer.controller';
import { PrayerService } from './modules/pastoral/prayer.service';
import { VolunteersController } from './modules/volunteers/volunteers.controller';
import { VolunteersService } from './modules/volunteers/volunteers.service';
import { WelfareController } from './modules/welfare/welfare.controller';
import { WelfareService } from './modules/welfare/welfare.service';
import { NotificationsController } from './modules/notifications/notifications.controller';
import { ReportsController } from './modules/reports/reports.controller';
import { ReportsService } from './modules/reports/reports.service';
import { AuditController } from './modules/audit/audit.controller';
import { ChurchController } from './modules/church/church.controller';
import { FilesController } from './modules/files/files.controller';
import { FilesService } from './modules/files/files.service';
import { StorageService } from './modules/files/storage';
import { MailService } from './modules/mail/mail.service';
import { UsersController } from './modules/users/users.controller';
import { UsersService } from './modules/users/users.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggingModule,
    // In-memory counters: move to Redis before running more than one instance.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      skipIf: () => process.env.NODE_ENV === 'test',
    }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: config.get('ACCESS_TOKEN_TTL_MINUTES', { infer: true }) * 60,
        },
      }),
    }),
    DatabaseModule,
  ],
  controllers: [
    HealthController,
    AuthController,
    UsersController,
    MembersController,
    VisitorsController,
    DepartmentsController,
    AttendanceController,
    EventsController,
    AnnouncementsController,
    PrayerController,
    CounsellingController,
    WelfareController,
    VolunteersController,
    NotificationsController,
    ReportsController,
    AuditController,
    ChurchController,
    FilesController,
  ],
  providers: [
    AuthService,
    CookieService,
    MailService,
    UsersService,
    MembersService,
    VisitorsService,
    DepartmentsService,
    AttendanceService,
    EventsService,
    AnnouncementsService,
    PrayerService,
    CounsellingService,
    WelfareService,
    VolunteersService,
    ReportsService,
    FilesService,
    StorageService,
    // Order matters: limit first, then forgery, then identity and permissions.
    { provide: APP_GUARD, useClass: ClientThrottlerGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
