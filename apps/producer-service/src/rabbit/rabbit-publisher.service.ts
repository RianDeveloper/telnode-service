import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, { ChannelWrapper } from 'amqp-connection-manager';
import { ConfirmChannel } from 'amqplib';
import { EventEnvelope, RABBIT_EXCHANGE, RABBIT_ROUTING_KEY } from '@common/index';

@Injectable()
export class RabbitPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitPublisherService.name);
  private channelWrapper!: ChannelWrapper;
  private connection = amqp.connect([
    this.configService.get<string>('RABBITMQ_URL') ?? 'amqp://guest:guest@localhost:5672/',
  ]);

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    this.channelWrapper = this.connection.createChannel({
      setup: async (channel: ConfirmChannel) => {
        await channel.assertExchange(RABBIT_EXCHANGE, 'topic', { durable: true });
      },
    });
  }

  async publish(event: EventEnvelope): Promise<void> {
    const payload = Buffer.from(JSON.stringify(event));
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.channelWrapper.publish(RABBIT_EXCHANGE, RABBIT_ROUTING_KEY, payload, {
          contentType: 'application/json',
          messageId: event.eventId,
        });
        this.logger.log(`Event published: ${event.eventId}`);
        return;
      } catch (error) {
        const errMessage = error instanceof Error ? error.message : String(error);
        this.logger.warn(`Publish attempt ${attempt} failed for ${event.eventId}: ${errMessage}`);
        if (attempt === maxAttempts) {
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, attempt * 500));
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.connection.close();
  }
}
