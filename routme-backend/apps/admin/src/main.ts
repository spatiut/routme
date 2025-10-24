// apps/api-admin/src/main.ts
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
import { AdminModule } from './app/admin/admin.module';
import { RpcExceptionFilter } from './libs/filter/rpc-exception.filter';
import { HttpExceptionFilter } from './libs/filter/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AdminModule);
  const config = app.get(ConfigService);

  // ✅ Pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // ✅ Exception + Serialization
  app.useGlobalFilters(
    new RpcExceptionFilter(),
    new HttpExceptionFilter(), 
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // ✅ Cookie & CORS
  app.use(cookieParser());
  app.enableCors({
    origin: 'http://localhost:3000',
    credentials: true,
  });

  // ✅ Global API prefix
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  // ✅ TCP Microservice bağlantısı
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.TCP,
    options: {
      host: config.get('ADMIN_HOST') || '127.0.0.1',
      port: parseInt(config.get('ADMIN_PORT') || '4101', 10),
    },
  });

  await app.startAllMicroservices();

  const port = parseInt(process.env.PORT || '4100', 10);
  await app.listen(port);

  Logger.log(`🚀 HTTP: http://localhost:${port}/${globalPrefix}`);
  Logger.log(`📡 TCP: ${config.get('ADMIN_HOST')}:${config.get('ADMIN_PORT')}`);
}

bootstrap();
