import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from './app.config';

const PORTFOLIO = 'https://marcobros1.github.io';
const FITVAL_WEB = 'https://fitval-web-marcodemiguel.netlify.app';
const DEV_WEB = 'http://localhost:5173';
const ACAO_HEADER = 'access-control-allow-origin';

@Controller('ping')
class PingController {
  @Get()
  ping() {
    return { ok: true };
  }
}

describe('configureApp (CORS)', () => {
  let originalOrigin: string | undefined;

  beforeEach(() => {
    originalOrigin = process.env.CORS_ORIGIN;
  });

  afterEach(() => {
    if (originalOrigin === undefined) {
      delete process.env.CORS_ORIGIN;
    } else {
      process.env.CORS_ORIGIN = originalOrigin;
    }
  });

  // configureApp lee CORS_ORIGIN al llamarlo: cada prueba monta su propia app
  async function getWithOrigin(origin: string) {
    const moduleRef = await Test.createTestingModule({
      controllers: [PingController],
    }).compile();

    const app: INestApplication = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    try {
      const req = request(app.getHttpServer()).get('/api/v1/ping');
      req.set('Origin', origin);
      return await req;
    } finally {
      await app.close();
    }
  }

  it('con CORS_ORIGIN en la web de FitVal, el portafolio recibe su propio origen', async () => {
    process.env.CORS_ORIGIN = FITVAL_WEB;

    const response = await getWithOrigin(PORTFOLIO);

    expect(response.headers[ACAO_HEADER]).toBe(PORTFOLIO);
  });

  it('con CORS_ORIGIN en la web de FitVal, esa web recibe su propio origen', async () => {
    process.env.CORS_ORIGIN = FITVAL_WEB;

    const response = await getWithOrigin(FITVAL_WEB);

    expect(response.headers[ACAO_HEADER]).toBe(FITVAL_WEB);
  });

  it('CORS_ORIGIN admite varios orígenes separados por comas, con o sin espacios', async () => {
    process.env.CORS_ORIGIN =
      'https://una.com, https://dos.com , https://tres.com ';

    const first = await getWithOrigin('https://una.com');
    expect(first.headers[ACAO_HEADER]).toBe('https://una.com');

    const second = await getWithOrigin('https://dos.com');
    expect(second.headers[ACAO_HEADER]).toBe('https://dos.com');

    const last = await getWithOrigin('https://tres.com');
    expect(last.headers[ACAO_HEADER]).toBe('https://tres.com');
  });

  it('con comas sin espacio detrás se permiten todos los orígenes de la lista y el portafolio', async () => {
    process.env.CORS_ORIGIN =
      'https://una.com,https://dos.com,https://tres.com';

    const first = await getWithOrigin('https://una.com');
    expect(first.headers[ACAO_HEADER]).toBe('https://una.com');

    const second = await getWithOrigin('https://dos.com');
    expect(second.headers[ACAO_HEADER]).toBe('https://dos.com');

    const last = await getWithOrigin('https://tres.com');
    expect(last.headers[ACAO_HEADER]).toBe('https://tres.com');

    const portfolio = await getWithOrigin(PORTFOLIO);
    expect(portfolio.headers[ACAO_HEADER]).toBe(PORTFOLIO);
  });

  it('sin CORS_ORIGIN se permite la web de desarrollo y el portafolio', async () => {
    delete process.env.CORS_ORIGIN;

    const dev = await getWithOrigin(DEV_WEB);
    expect(dev.headers[ACAO_HEADER]).toBe(DEV_WEB);

    const portfolio = await getWithOrigin(PORTFOLIO);
    expect(portfolio.headers[ACAO_HEADER]).toBe(PORTFOLIO);
  });

  it('con CORS_ORIGIN vacía se permite la web de desarrollo y el portafolio', async () => {
    process.env.CORS_ORIGIN = '';

    const dev = await getWithOrigin(DEV_WEB);
    expect(dev.headers[ACAO_HEADER]).toBe(DEV_WEB);

    const portfolio = await getWithOrigin(PORTFOLIO);
    expect(portfolio.headers[ACAO_HEADER]).toBe(PORTFOLIO);
  });

  it('con CORS_ORIGIN puesta en la web de FitVal, localhost no está permitido', async () => {
    process.env.CORS_ORIGIN = FITVAL_WEB;

    const response = await getWithOrigin(DEV_WEB);

    expect(response.headers[ACAO_HEADER]).toBeUndefined();
  });

  it('un origen no permitido no recibe la cabecera y conserva estado y cuerpo', async () => {
    process.env.CORS_ORIGIN = FITVAL_WEB;

    const response = await getWithOrigin('https://otro-ejemplo.com');

    expect(response.headers[ACAO_HEADER]).toBeUndefined();
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });
});
