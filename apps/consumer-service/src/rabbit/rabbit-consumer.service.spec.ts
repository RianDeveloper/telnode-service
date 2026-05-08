import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { InMemoryIdempotencyService } from '@common/index';
import { TelegramService } from '../telegram/telegram.service';
import { RabbitConsumerService } from './rabbit-consumer.service';

describe('RabbitConsumerService', () => {
  it('initializes module', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        RabbitConsumerService,
        InMemoryIdempotencyService,
        {
          provide: ConfigService,
          useValue: { get: () => 'amqp://guest:guest@localhost:5672/' },
        },
        {
          provide: TelegramService,
          useValue: { sendEvent: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    const service = moduleRef.get(RabbitConsumerService);
    expect(service).toBeDefined();
  });
});
