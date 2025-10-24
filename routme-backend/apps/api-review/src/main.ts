import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import {
  ValidationPipe,
  ClassSerializerInterceptor,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import cookieParser from 'cookie-parser';

import { ConfigService } from '@nestjs/config';
import { ReviewModule } from './app/review/review.module';
import { RpcExceptionFilter } from './libs/filter/rpc-exception.filter';
import { HttpExceptionFilter } from './libs/filter/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(ReviewModule);
  const config = app.get(ConfigService);

  // ✅ Global HTTP middleware'leri
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(
    new RpcExceptionFilter(),
    new HttpExceptionFilter(), 
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.use(cookieParser());
  app.enableCors({
    origin: 'http://localhost:3000',
    credentials: true,
  });

  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.TCP,
    options: {
      host: config.get('REVIEW_HOST') || '127.0.0.1',
      port: parseInt(config.get('REVIEW_TCP_PORT') || '4007', 10),
    },
  });

  await app.startAllMicroservices();

  const port = parseInt(process.env.PORT || '4006', 10);
  await app.listen(port);

  Logger.log(`🚀 HTTP: http://localhost:${port}/api`);
  Logger.log(`📡 TCP: ${config.get('REVIEW_HOST')}:${config.get('REVIEW_TCP_PORT')}`);
}

bootstrap();
