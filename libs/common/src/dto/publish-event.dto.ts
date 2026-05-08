import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PublishEventDto {
  @ApiProperty({ example: 'order.created' })
  @IsString()
  @IsNotEmpty()
  eventType!: string;

  @ApiProperty({ example: { orderId: '123', amount: 500 } })
  @IsObject()
  payload!: Record<string, unknown>;

  @ApiPropertyOptional({ example: { source: 'api' } })
  @IsOptional()
  @IsObject()
  meta?: Record<string, unknown>;
}
