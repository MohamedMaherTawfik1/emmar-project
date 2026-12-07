import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { trustedProxyCidrs, validateConfig } from './config/config';
import { ApiErrorFilter } from './common/filters/api-error.filter';
import { createRequestLimiter } from './common/guards/request-limiter';

async function bootstrap() {
  validateConfig();
  const app = await NestFactory.create(AppModule);
  const proxyCidrs=trustedProxyCidrs();
  if(proxyCidrs.length) app.getHttpAdapter().getInstance().set('trust proxy',proxyCidrs);
  app.use(helmet());
  app.use(createRequestLimiter());
  app.use((_req: any, res: any, next: () => void) => { res.setHeader('Cache-Control', 'no-store'); res.setHeader('Referrer-Policy', 'no-referrer'); next(); });
  app.useGlobalFilters(new ApiErrorFilter());
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  const options = new DocumentBuilder().setTitle('HQI S01 API').setVersion('1').addBearerAuth().build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, options));
  const port = Number(process.env.PORT ?? '3001');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  await app.listen(port, '127.0.0.1');
}
void bootstrap();
