export type ErrorCode =
  | 'invalid'
  | 'unavailable'
  | 'deadline_exceeded'
  | 'cancelled'
  | 'overloaded'
  | 'internal';

export class FabricError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'FabricError';
  }
}

export interface Envelope<T> {
  version: 1;
  service: string;
  method: string;
  requestId: string;
  correlationId?: string;
  deadline: number;
  payload: T;
}

export interface Schema<T> {
  parse(value: unknown): T;
}

export interface CallOptions {
  signal?: AbortSignal;
  deadline?: number;
  correlationId?: string;
}

export interface Transport {
  request(envelope: Envelope<unknown>, signal: AbortSignal): Promise<unknown>;
  close?(): Promise<void> | void;
}

export interface Resolver {
  resolve(service: string): Transport | undefined;
}

export interface Method<Req, Res> {
  request: Schema<Req>;
  response: Schema<Res>;
  handler: (request: Req, context: CallContext) => Promise<Res> | Res;
}

export interface CallContext {
  signal: AbortSignal;
  envelope: Envelope<unknown>;
}

type Methods = Record<string, Method<any, any>>;

const randomId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

function asFabricError(error: unknown): FabricError {
  if (error instanceof FabricError) return error;
  if (error instanceof Error && error.name === 'AbortError') return new FabricError('cancelled', 'Request cancelled', error);
  return new FabricError('internal', 'Internal error', error);
}

function ensureActive(signal: AbortSignal, deadline: number): void {
  if (signal.aborted) {
    if (signal.reason instanceof FabricError) throw signal.reason;
    throw new FabricError('cancelled', 'Request cancelled');
  }
  if (Date.now() >= deadline) throw new FabricError('deadline_exceeded', 'Deadline exceeded');
}

function linkedSignal(options: CallOptions, deadline: number): { signal: AbortSignal; close(): void } {
  const controller = new AbortController();
  const timeout = Math.max(0, deadline - Date.now());
  const timer = setTimeout(() => controller.abort(new FabricError('deadline_exceeded', 'Deadline exceeded')), timeout);
  const abort = () => controller.abort(options.signal?.reason);
  if (options.signal?.aborted) abort();
  else options.signal?.addEventListener('abort', abort, { once: true });
  return {
    signal: controller.signal,
    close() {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', abort);
    },
  };
}

export class FabricServer implements Transport {
  private closed = false;
  private inFlight = 0;

  constructor(
    private readonly service: string,
    private readonly methods: Methods,
    private readonly maxConcurrency = 100,
  ) {}

  async request(envelope: Envelope<unknown>, signal: AbortSignal): Promise<unknown> {
    if (this.closed) throw new FabricError('unavailable', 'Server is closed');
    if (envelope.version !== 1 || envelope.service !== this.service || !envelope.method) {
      throw new FabricError('invalid', 'Invalid envelope');
    }
    const method = this.methods[envelope.method];
    if (!method) throw new FabricError('unavailable', 'Unknown method');
    if (this.inFlight >= this.maxConcurrency) throw new FabricError('overloaded', 'Server is saturated');

    this.inFlight += 1;
    try {
      ensureActive(signal, envelope.deadline);
      const request = method.request.parse(envelope.payload);
      const response = await method.handler(request, { signal, envelope });
      ensureActive(signal, envelope.deadline);
      return method.response.parse(response);
    } catch (error) {
      throw asFabricError(error);
    } finally {
      this.inFlight -= 1;
    }
  }

  close(): void {
    this.closed = true;
  }
}

export class InMemoryResolver implements Resolver {
  private readonly services = new Map<string, Transport>();

  register(service: string, transport: Transport): void {
    this.services.set(service, transport);
  }

  resolve(service: string): Transport | undefined {
    return this.services.get(service);
  }
}

export class FabricClient {
  private closed = false;

  constructor(
    private readonly resolver: Resolver,
    private readonly defaultDeadlineMs = 3_000,
  ) {}

  async call<Req, Res>(service: string, method: string, payload: Req, schema: Schema<Res>, options: CallOptions = {}): Promise<Res> {
    if (this.closed) throw new FabricError('unavailable', 'Client is closed');
    const transport = this.resolver.resolve(service);
    if (!transport) throw new FabricError('unavailable', `Service unavailable: ${service}`);
    const deadline = options.deadline ?? Date.now() + this.defaultDeadlineMs;
    const linked = linkedSignal(options, deadline);
    try {
      ensureActive(linked.signal, deadline);
      const value = await transport.request({ version: 1, service, method, requestId: randomId(), correlationId: options.correlationId, deadline, payload }, linked.signal);
      ensureActive(linked.signal, deadline);
      return schema.parse(value);
    } catch (error) {
      const reason = linked.signal.reason;
      if (reason instanceof FabricError && reason.code === 'deadline_exceeded') throw reason;
      throw asFabricError(error);
    } finally {
      linked.close();
    }
  }

  close(): void {
    this.closed = true;
  }
}

export const stringSchema: Schema<string> = {
  parse(value) {
    if (typeof value !== 'string') throw new FabricError('invalid', 'Expected string');
    return value;
  },
};
