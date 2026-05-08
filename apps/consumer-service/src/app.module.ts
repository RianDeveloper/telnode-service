import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { InMemoryIdempotencyService } from '@common/index';
import { RabbitConsumerService } from './rabbit/rabbit-consumer.service';
import { TelegramService } from './telegram/telegram.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  providers: [InMemoryIdempotencyService, RabbitConsumerService, TelegramService],
})
export class AppModule {}
