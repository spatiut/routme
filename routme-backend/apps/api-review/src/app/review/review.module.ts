import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_PIPE } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';

import { Review } from '../entities/review.entity';
import { ReviewController } from './review.controller';
import { ReviewMessageController } from '../message/review-message.controller';
import { ReviewService } from './review.service';

import { LoggerModule } from '../../libs/logger/logger.module';
import { LoggerService } from '../../libs/logger/logger.service';
import { ThrottlerModule } from '@nestjs/throttler';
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
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST'),
        port: +config.get('DB_PORT'),
        username: config.get('DB_USERNAME'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        entities: [Review],
        synchronize: true, // dev ortamı için
      }),
      inject: [ConfigService],
    }),

    TypeOrmModule.forFeature([Review]),

    LoggerModule,
  ],

  controllers: [ReviewController, ReviewMessageController],

  providers: [
    ReviewService,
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
  ],
})
export class ReviewModule {}
