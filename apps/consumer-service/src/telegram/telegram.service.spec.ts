import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { TelegramService } from './telegram.service';

jest.mock('axios');

describe('TelegramService', () => {
  const mockedAxios = axios as jest.Mocked<typeof axios>;

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('sends message successfully', async () => {
    mockedAxios.post.mockResolvedValue({ data: { ok: true } });
    const moduleRef = await Test.createTestingModule({
      providers: [
        TelegramService,
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => {
              if (key === 'TELEGRAM_BOT_TOKEN') return 'token';
              if (key === 'TELEGRAM_CHAT_ID') return 'chat';
              return undefined;
            },
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(TelegramService);
    await service.sendEvent({
      eventId: 'id-1',
      eventType: 'x',
      occurredAt: new Date().toISOString(),
      payload: { hello: 'world' },
    });

    expect(mockedAxios.post).toHaveBeenCalledTimes(1);
  });
});
