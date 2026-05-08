import { Injectable } from '@nestjs/common';
import { PublishEventDto, EventEnvelope } from '@common/index';
import { randomUUID } from 'crypto';
import { RabbitPublisherService } from '../rabbit/rabbit-publisher.service';

@Injectable()
export class EventsService {
  constructor(private readonly rabbitPublisher: RabbitPublisherService) {}

  async publish(dto: PublishEventDto) {
    const event: EventEnvelope = {
      eventId: randomUUID(),
      eventType: dto.eventType,
      occurredAt: new Date().toISOString(),
      payload: dto.payload,
      meta: dto.meta,
    };

    await this.rabbitPublisher.publish(event);
    return { status: 'accepted', eventId: event.eventId };
  }
}
