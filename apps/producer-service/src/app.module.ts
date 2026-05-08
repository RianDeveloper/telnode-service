import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { EventsController } from './events/events.controller';
import { EventsService } from './events/events.service';
import { RabbitPublisherService } from './rabbit/rabbit-publisher.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [HealthController, EventsController],
  providers: [EventsService, RabbitPublisherService],
})
export class AppModule {}
