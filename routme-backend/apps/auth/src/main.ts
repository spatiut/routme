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
import { RpcExceptionFilter } from './lib/filter/rpc-exception.filter';
import { HttpExceptionFilter } from './lib/filter/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // ✅ Global HTTP middleware'leri
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.use(cookieParser());
  app.enableCors({
    origin: 'http://localhost:3000',
    credentials: true,
  });

  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  app.useGlobalFilters(
    new RpcExceptionFilter(),
    new HttpExceptionFilter(), 
  );

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.TCP,
    options: {
      host: config.get('AUTH_HOST') || '127.0.0.1',
      port: parseInt(config.get('AUTH_TCP_PORT') || '4001', 10),
    },
  });

  //app.useGlobalFilters(new RpcExceptionFilter());

  await app.startAllMicroservices();

  const port = parseInt(process.env.PORT || '4000', 10);
  await app.listen(port);

  Logger.log(`🚀 HTTP: http://localhost:${port}/api`);
  Logger.log(`📡 TCP: ${config.get('AUTH_HOST')}:${config.get('AUTH_TCP_PORT')}`);
}

bootstrap();
