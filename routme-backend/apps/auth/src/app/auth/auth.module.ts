import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { JwtModule } from '@nestjs/jwt';

import { User } from '../entities/user.entity';
import { RenterProfile } from '../entities/renter.entity';
import { HostProfile } from '../entities/host.entity';
import { RefreshToken } from '../entities/refresh-token.entity';
import { AuditLog } from '../logging/audit-log.entity';
import { PasswordResetLog } from '../logging/password-reset-log.entity';
import { PolicyVersion } from '../entities/policy-version.entity';
import { UserPolicyAgreement } from '../entities/user-policy-agreement.entity';
import { FavoriteVehicle } from '../entities/favorite-vehicle.entity';
import { MfaSettings } from '../../lib/mfa/mfa.entity';
import { UserSession } from '../../lib/session/session.entity';

import { AuthController } from './auth.controller';
import { AuthMessageController } from '../message/auth-message.controller';
import { PolicyController } from '../policy/policy.controller';

import { AuthService } from './auth.service';
import { JwtStrategy } from '../../lib/jwt/jwt.strategy';
import { AuthCleanupService } from '../services/auth-cleanup.service';
import { RefreshTokenCleanerService } from '../services/refresh-token-cleaner.service';
import { PolicyService } from '../policy/policy.service';
import { AuditLogService } from '../logging/audit-log.service';
import { PasswordResetLogService } from '../logging/password-reset-log.service';
import { MfaService } from '../../lib/mfa/mfa.service';
import { SessionService } from '../../lib/session/session.service';
import { OAuthService } from '../../lib/oauth/oauth.service';
import { PermissionsGuard } from '../../lib/permissions/permissions.guard';
import { FieldEncryptionService } from '../../lib/encryption/field-encryption.service';
import { EncryptedRepositoryService } from '../../lib/encryption/encrypted-repository.service';

import { LoggerModule } from '../../lib/logger/logger.module';
import { LoggerService } from '../../lib/logger/logger.service';

import { UserProfileModule } from '../user-profile/user-profile.module';
import { VehicleClientModule } from '../vehicle-client.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 20,
        },
      ],
      errorMessage: () => 'Çok fazla istek. Lütfen 60 saniye sonra tekrar deneyin.',
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST'),
        port: +config.get('DB_PORT'),
        username: config.get('DB_USERNAME'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        entities: [
          User,
          RenterProfile,
          HostProfile,
          RefreshToken,
          AuditLog,
          PasswordResetLog,
          PolicyVersion,
          UserPolicyAgreement,
          FavoriteVehicle,
          MfaSettings,
          UserSession,
        ],
        synchronize: true,
      }),
      inject: [ConfigService],
    }),

    TypeOrmModule.forFeature([
      User,
      RenterProfile,
      HostProfile,
      RefreshToken,
      AuditLog,
      PasswordResetLog,
      PolicyVersion,
      UserPolicyAgreement,
      FavoriteVehicle,
      MfaSettings,
      UserSession,
    ]),

    ScheduleModule.forRoot(),
    UserProfileModule,
    VehicleClientModule,
    LoggerModule,

    ClientsModule.registerAsync([
      {
        name: 'VEHICLE_SERVICE',
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get('VEHICLE_HOST'),
            port: config.get('VEHICLE_TCP_PORT'),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'BOOKING_SERVICE',
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get('BOOKING_HOST'),
            port: config.get('BOOKING_TCP_PORT'),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'MAIL_SERVICE',
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get('MAIL_HOST'),
            port: config.get('MAIL_TCP_PORT'),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'CHAT_SERVICE',
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get('CHAT_HOST'),
            port: config.get('CHAT_TCP_PORT'),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'REVIEW_SERVICE',
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get('REVIEW_HOST'),
            port: config.get('REVIEW_TCP_PORT'),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'NOTIFICATION_SERVICE',
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get('NOTIFICATION_HOST'),
            port: config.get('NOTIFICATION_TCP_PORT'),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'ADMIN_SERVICE',
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get('ADMIN_HOST'),
            port: config.get('ADMIN_TCP_PORT'),
          },
        }),
        inject: [ConfigService],
      },
    ]),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
      inject: [ConfigService],
    }),
  ],

  controllers: [AuthController, AuthMessageController, PolicyController],

  providers: [
    AuthService,
    JwtStrategy,
    AuthCleanupService,
    RefreshTokenCleanerService,
    PolicyService,
    AuditLogService,
    PasswordResetLogService,
    LoggerService,
    MfaService,
    SessionService,
    OAuthService,
    PermissionsGuard,
    FieldEncryptionService,
    EncryptedRepositoryService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },   
    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          whitelist: true,
          transform: true,
          forbidNonWhitelisted: false,
        }),
    },
  ],
})
export class AuthModule {}