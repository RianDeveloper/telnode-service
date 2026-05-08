import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PublishEventDto } from '@common/index';
import { EventsService } from './events.service';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Publish event to RabbitMQ' })
  @ApiBody({ type: PublishEventDto })
  @ApiResponse({ status: 202, description: 'Event accepted for processing' })
  async publish(@Body() dto: PublishEventDto) {
    return this.eventsService.publish(dto);
  }
}
