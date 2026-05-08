import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, { AmqpConnectionManager, ChannelWrapper } from 'amqp-connection-manager';
import { Channel, ConsumeMessage } from 'amqplib';
import {
  EventDeliveryHeaders,
  EventEnvelope,
  InMemoryIdempotencyService,
  MAX_RETRY_COUNT,
  RABBIT_DLQ,
  RABBIT_EXCHANGE,
  RABBIT_QUEUE,
  RABBIT_ROUTING_KEY,
} from '@common/index';
import { TelegramService } from '../telegram/telegram.service';

@Injectable()
export class RabbitConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitConsumerService.name);
  private connection!: AmqpConnectionManager;
  private channelWrapper!: ChannelWrapper;

  constructor(
    private readonly configService: ConfigService,
    private readonly telegramService: TelegramService,
    private readonly idempotencyService: InMemoryIdempotencyService,
  ) {}

  onModuleInit(): void {
    const rabbitUrl =
      this.configService.get<string>('RABBITMQ_URL') ?? 'amqp://guest:guest@localhost:5672/';
    this.connection = amqp.connect([rabbitUrl]);
    this.channelWrapper = this.connection.createChannel({
      setup: async (channel: Channel) => this.setupAndConsume(channel),
    });
  }

  private async setupAndConsume(channel: Channel): Promise<void> {
    await channel.assertExchange(RABBIT_EXCHANGE, 'topic', { durable: true });
    await channel.assertQueue(RABBIT_DLQ, { durable: true });
    await channel.assertQueue(RABBIT_QUEUE, {
      durable: true,
      deadLetterExchange: '',
      deadLetterRoutingKey: RABBIT_DLQ,
    });
    await channel.bindQueue(RABBIT_QUEUE, RABBIT_EXCHANGE, RABBIT_ROUTING_KEY);
    await channel.prefetch(10);

    await channel.consume(RABBIT_QUEUE, async (message) => {
      if (!message) return;
      await this.handleMessage(channel, message);
    });

    this.logger.log('Rabbit consumer is ready');
  }

  private async handleMessage(channel: Channel, message: ConsumeMessage): Promise<void> {
    try {
      const event = JSON.parse(message.content.toString('utf8')) as EventEnvelope;

      if (this.idempotencyService.isProcessed(event.eventId)) {
        this.logger.log(`Skip duplicate event ${event.eventId}`);
        channel.ack(message);
        return;
      }

      await this.telegramService.sendEvent(event);
      this.idempotencyService.markProcessed(event.eventId);
      channel.ack(message);
      this.logger.log(`Message processed successfully: ${event.eventId}`);
    } catch (error) {
      const headers = (message.properties.headers ?? {}) as EventDeliveryHeaders;
      const retryCount = Number(headers['x-retry-count'] ?? 0);
      const errMessage = error instanceof Error ? error.message : String(error);

      if (retryCount < MAX_RETRY_COUNT) {
        channel.nack(message, false, false);
        await channel.sendToQueue(RABBIT_QUEUE, message.content, {
          headers: { 'x-retry-count': retryCount + 1 },
          persistent: true,
          messageId: message.properties.messageId,
          contentType: 'application/json',
        });
        this.logger.warn(`Message requeued, retry ${retryCount + 1}. Error: ${errMessage}`);
        return;
      }

      channel.nack(message, false, false);
      await channel.sendToQueue(RABBIT_DLQ, message.content, {
        headers: { 'x-retry-count': retryCount },
        persistent: true,
        messageId: message.properties.messageId,
        contentType: 'application/json',
      });
      this.logger.error(`Message moved to DLQ after retries. Error: ${errMessage}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.connection.close();
  }
}
