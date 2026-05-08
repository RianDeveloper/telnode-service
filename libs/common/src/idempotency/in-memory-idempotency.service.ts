import { Injectable } from '@nestjs/common';

@Injectable()
export class InMemoryIdempotencyService {
  private readonly storage = new Map<string, number>();
  private readonly ttlMs = 60 * 60 * 1000;

  isProcessed(eventId: string): boolean {
    this.cleanupExpired();
    return this.storage.has(eventId);
  }

  markProcessed(eventId: string): void {
    this.storage.set(eventId, Date.now() + this.ttlMs);
  }

  private cleanupExpired(): void {
    const now = Date.now();
    for (const [eventId, expiresAt] of this.storage.entries()) {
      if (expiresAt <= now) {
        this.storage.delete(eventId);
      }
    }
  }
}
