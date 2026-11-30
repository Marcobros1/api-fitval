import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Pool } from 'pg';
import { AppModule } from './app.module';
import { configureApp } from './app.config';

// CORS con la misma configuración que main.ts (configureApp), sin base de datos real
describe('CORS', () => {
  const WEB = 'https://fitval-web-marcodemiguel.netlify.app';
  let app: INestApplication;

  beforeAll(async () => {
    process.env.CORS_ORIGIN = WEB;
    const pool = {
      query: jest.fn().mockResolvedValue({ rows: [{ database: 'fitval' }] }),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Pool)
      .useValue(pool)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    delete process.env.CORS_ORIGIN;
  });

  it('el health se puede leer desde cualquier web (por ejemplo, el portfolio)', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('Origin', 'https://marcobros1.github.io');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe('*');
  });

  it('el resto de la API sigue abierto solo a la web de FitVal', async () => {
    const response = await request(app.getHttpServer())
      .options('/api/v1/plans')
      .set('Origin', WEB)
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'authorization');

    expect(response.headers['access-control-allow-origin']).toBe(WEB);
  });

  it('otra web no puede leer el resto de la API', async () => {
    const response = await request(app.getHttpServer())
      .options('/api/v1/plans')
      .set('Origin', 'https://marcobros1.github.io')
      .set('Access-Control-Request-Method', 'GET');

    expect(response.headers['access-control-allow-origin']).not.toBe('*');
    expect(response.headers['access-control-allow-origin']).not.toBe(
      'https://marcobros1.github.io',
    );
  });
});
