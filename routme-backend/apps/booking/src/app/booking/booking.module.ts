import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';

import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { Booking } from '../entities/booking.entity';
import { BookingArchive } from '../entities/booking-archive.entity';
import { BookingController } from './booking.controller';

import { BookingService } from './booking.service';
import { JwtStrategy } from '../../libs/jwt/jwt.strategy';
import { InsuranceService } from '../insurance/insurance.service';
import { BookingFlagScheduler } from './booking.scheduler';

import { LoggerModule } from '../../libs/logger/logger.module';
import { LoggerService } from '../../libs/logger/logger.service';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { BookingMessageController } from '../message/booking-message.controller';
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
    }),
    PassportModule,

    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
      inject: [ConfigService],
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
        entities: [Booking, BookingArchive],
        synchronize: true,
      }),
      inject: [ConfigService],
    }),

    TypeOrmModule.forFeature([Booking, BookingArchive]),

    ClientsModule.registerAsync([
      {
        name: 'AUTH_SERVICE',
        imports: [ConfigModule],
        useFactory: (config: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: config.get('AUTH_HOST'),
            port: config.get('AUTH_TCP_PORT'),
          },
        }),
        inject: [ConfigService],
      },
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

    LoggerModule,
  ],

  controllers: [BookingController, BookingMessageController],

  providers: [
    BookingService,
    JwtStrategy,
    InsuranceService,
    BookingFlagScheduler,
    LoggerService,

    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          whitelist: true,
          transform: true,
          forbidNonWhitelisted: false,
        }),
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class BookingModule {}