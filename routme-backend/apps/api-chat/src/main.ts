// apps/api-chat/src/main.ts
import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import {
  ValidationPipe,
  ClassSerializerInterceptor,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import express from 'express';
import { IoAdapter } from '@nestjs/platform-socket.io';

import { ConfigService } from '@nestjs/config';
import { ChatModule } from './app/chat/chat.module';
import { RpcExceptionFilter } from './lib/filter/rpc-exception.filter';
import { HttpExceptionFilter } from './lib/filter/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(ChatModule);
  const config = app.get(ConfigService);

  // ✅ WebSocket adapter
  app.useWebSocketAdapter(new IoAdapter(app));

  // ✅ Body parser middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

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
    origin: [
      'http://localhost:3000',
      'http://192.168.1.151:3000',
      'http://192.168.1.151:8081',
      'http://localhost:8081',
      'exp://192.168.1.151:8081',
      'exp://localhost:8081',
    ],
    credentials: true,
  });

  // ✅ Global API prefix
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  // ✅ TCP Microservice bağlantısı
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.TCP,
    options: {
      host: config.get('CHAT_HOST') || '127.0.0.1',
      port: parseInt(config.get('CHAT_TCP_PORT') || '4011', 10),
    },
  });

  await app.startAllMicroservices();

  const port = parseInt(process.env.PORT || '4010', 10);
  await app.listen(port, '0.0.0.0');

  Logger.log(`🚀 HTTP: http://localhost:${port}/${globalPrefix}`);
  Logger.log(`📡 TCP: ${config.get('CHAT_HOST')}:${config.get('CHAT_TCP_PORT')}`);
  Logger.log(`🔌 WebSocket: ws://localhost:${port}/chat`);
  Logger.log(`🌐 Network WebSocket: ws://192.168.1.151:${port}/chat`);
}

bootstrap();
