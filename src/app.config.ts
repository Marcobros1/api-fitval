import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import type { CorsOptionsDelegate } from '@nestjs/common/interfaces/external/cors-options.interface';
import helmet from 'helmet';
import { AbstractHttpAdapter } from '@nestjs/core';

export function configureApp(app: INestApplication): void {
  // CORS: solo esta web puede usar la API desde el navegador.
  // En Render, la dirección sale de la variable CORS_ORIGIN. En tu ordenador, la de Vite.
  // Excepción: el health es público y no da datos, así que cualquier web puede leerlo
  // (el portfolio lo usa para mostrar si la API está en línea).
  const webOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  const corsPerRoute: CorsOptionsDelegate<{ url?: string }> = (
    req,
    callback,
  ) => {
    const isHealth = /^\/api\/v\d+\/health(\?|$)/.test(req.url ?? '');
    callback(null, { origin: isHealth ? '*' : webOrigin });
  };
  app.enableCors(corsPerRoute);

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
