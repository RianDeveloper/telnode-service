export interface EventEnvelope<TPayload = unknown> {
  eventId: string;
  eventType: string;
  occurredAt: string;
  payload: TPayload;
  meta?: Record<string, unknown>;
}

export interface EventDeliveryHeaders {
  'x-retry-count'?: number;
}
