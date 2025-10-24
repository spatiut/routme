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
import { VehicleModule } from './app/vehicle/vehicle.module';
import { RpcExceptionFilter } from './lib/filter/rpc-exception.filter';
import { HttpExceptionFilter } from './lib/filter/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(VehicleModule);
  const config = app.get(ConfigService);

  // ✅ Middleware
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

  // ✅ TCP mikroservis
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.TCP,
    options: {
      host: config.get('VEHICLE_HOST') || '127.0.0.1',
      port: parseInt(config.get('VEHICLE_TCP_PORT') || '4003', 10),
    },
  });

  await app.startAllMicroservices();

  const port = parseInt(process.env.PORT || '4002', 10);
  await app.listen(port);

  Logger.log(`🚗 Vehicle HTTP: http://localhost:${port}/api`);
  Logger.log(`📡 Vehicle TCP: ${config.get('VEHICLE_HOST')}:${config.get('VEHICLE_TCP_PORT')}`);
}

bootstrap();
