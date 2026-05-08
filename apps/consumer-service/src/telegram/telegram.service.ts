import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { EventEnvelope } from '@common/index';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private readonly botToken: string;
  private readonly chatId: string;

  constructor(private readonly configService: ConfigService) {
    this.botToken = this.configService.get<string>('TELEGRAM_BOT_TOKEN') ?? '';
    this.chatId = this.configService.get<string>('TELEGRAM_CHAT_ID') ?? '';
  }

  async sendEvent(event: EventEnvelope): Promise<void> {
    if (!this.botToken || !this.chatId) {
      this.logger.warn('Telegram credentials are not configured, skipping notification');
      return;
    }

    const text = [
      `New event: ${event.eventType}`,
      `eventId: ${event.eventId}`,
      `occurredAt: ${event.occurredAt}`,
      `payload: ${JSON.stringify(event.payload)}`,
    ].join('\n');

    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await axios.post(url, {
          chat_id: this.chatId,
          text,
        });
        this.logger.log(`Telegram notification sent for ${event.eventId}`);
        return;
      } catch (error) {
        const errMessage = error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Telegram send attempt ${attempt} failed for ${event.eventId}: ${errMessage}`,
        );
        if (attempt === maxAttempts) {
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, attempt * 500));
      }
    }
  }
}
