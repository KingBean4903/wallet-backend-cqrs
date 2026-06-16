import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { json } from 'express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(
      json({
          verify: (req: any, res: any, buf: Buffer) => {
              if (buf && buf.length) {
                  req.rawBody = buf.toString('utf-8')
              }
          }
      })
  )

  app.enableCors({
      origin: '*',
      methods: 'GET,HEAD,POST,PUT,DELETE,PATCH',
      allowedHeaders: 'Content-Type, Accept, Idempotency-Key',
      exposedHeaders: 'Idempotency-Key'
  })
  await app.listen(process.env.PORT ?? 4800);
}
bootstrap();
