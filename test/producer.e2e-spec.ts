import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../apps/producer-service/src/app.module';
import { RabbitPublisherService } from '../apps/producer-service/src/rabbit/rabbit-publisher.service';

describe('ProducerService (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(RabbitPublisherService)
      .useValue({ publish: jest.fn().mockResolvedValue(undefined) })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/events (POST) accepts event', async () => {
    await request(app.getHttpServer())
      .post('/events')
      .send({
        eventType: 'order.created',
        payload: { orderId: '1' },
      })
      .expect(202)
      .expect((res) => {
        expect(res.body.status).toBe('accepted');
        expect(res.body.eventId).toBeDefined();
      });
  });
});
