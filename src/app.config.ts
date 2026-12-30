import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import helmet from 'helmet';
import { AbstractHttpAdapter } from '@nestjs/core';

const PORTFOLIO_ORIGIN = 'https://marcobros1.github.io';
const DEV_ORIGIN = 'http://localhost:5173';

export function configureApp(app: INestApplication): void {
  // CORS: el portafolio va fijo para no depender de la variable de Render.
  const configuredOrigins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');

  const corsOrigins = [
    ...(configuredOrigins.length > 0 ? configuredOrigins : [DEV_ORIGIN]),
    PORTFOLIO_ORIGIN,
  ];

  app.enableCors({ origin: corsOrigins });

  app.setGlobalPrefix('api');

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.use(
    helmet({
      // Deja que el frontend (otro origen) muestre las fotos de /uploads
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // trust proxy para que el rate limiter funcione detrás de proxy (Render, nginx, etc.)
  const httpAdapter = app.getHttpAdapter();
  const instance = httpAdapter.getInstance() as AbstractHttpAdapter & {
    set: (key: string, value: number) => void;
  };
  instance.set('trust proxy', 1);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
