import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
      origin: '*',
      methods: 'GET,HEAD,POST,PUT,DELETE,PATCH',
      allowedHeaders: 'Content-Type, Accept, Idempotency-Key',
      exposedHeaders: 'Idempotency-Key'
  })
  await app.listen(process.env.PORT ?? 4500);
}
bootstrap();
