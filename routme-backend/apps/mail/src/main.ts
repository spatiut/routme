// apps/api-mail/src/main.ts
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
import { AppModule } from './app/app.module';
import { RpcExceptionFilter } from './libs/filter/rpc-exception.filter';
import { HttpExceptionFilter } from './libs/filter/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.use(cookieParser());
  app.useGlobalFilters(
    new RpcExceptionFilter(),
    new HttpExceptionFilter(), 
  );

  app.enableCors({
    origin: 'http://localhost:3000',
    credentials: true,
  });

  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  // TCP mikroservis (mail listener)
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.TCP,
    options: {
      host: config.get('MAIL_HOST') || '127.0.0.1',
      port: parseInt(config.get('MAIL_TCP_PORT') || '4009', 10),
    },
  });

  await app.startAllMicroservices();

  const port = parseInt(process.env.PORT || '4008', 10);
  await app.listen(port);

  Logger.log(`🚀 HTTP Server: http://localhost:${port}/${globalPrefix}`);
  Logger.log(`📡 TCP Mail Service listening on ${config.get('MAIL_HOST')}:${config.get('MAIL_TCP_PORT')}`);
}

bootstrap();

