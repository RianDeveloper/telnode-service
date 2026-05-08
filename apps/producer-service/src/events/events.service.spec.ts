import { Test } from '@nestjs/testing';
import { EventsService } from './events.service';
import { RabbitPublisherService } from '../rabbit/rabbit-publisher.service';

describe('EventsService', () => {
  it('publishes event and returns eventId', async () => {
    const publish = jest.fn().mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      providers: [
        EventsService,
        {
          provide: RabbitPublisherService,
          useValue: { publish },
        },
      ],
    }).compile();

    const service = moduleRef.get(EventsService);
    const result = await service.publish({
      eventType: 'order.created',
      payload: { orderId: '42' },
    });

    expect(result.status).toBe('accepted');
    expect(result.eventId).toBeDefined();
    expect(publish).toHaveBeenCalledTimes(1);
  });
});
