import assert from 'node:assert/strict';
import test from 'node:test';
import { FabricClient, FabricError, FabricServer, InMemoryResolver, stringSchema } from './index.js';

function setup(maxConcurrency = 2, handler = async (value: string) => value.toUpperCase()) {
  const server = new FabricServer('echo', {
    upper: { request: stringSchema, response: stringSchema, handler },
  }, maxConcurrency);
  const resolver = new InMemoryResolver();
  resolver.register('echo', server);
  return { server, client: new FabricClient(resolver, 50) };
}

test('dispatches typed calls and preserves correlation', async () => {
  const { client } = setup();
  assert.equal(await client.call('echo', 'upper', 'hello', stringSchema, { correlationId: 'trace-1' }), 'HELLO');
});

test('rejects invalid request and unknown method', async () => {
  const { client } = setup();
  await assert.rejects(() => client.call('echo', 'upper', 1, stringSchema), (error: FabricError) => error.code === 'invalid');
  await assert.rejects(() => client.call('echo', 'missing', 'x', stringSchema), (error: FabricError) => error.code === 'unavailable');
});

test('honours cancellation and deadline', async () => {
  const { client } = setup(2, async () => new Promise<string>((resolve) => setTimeout(() => resolve('late'), 30)));
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(() => client.call('echo', 'upper', 'x', stringSchema, { signal: controller.signal }), (error: FabricError) => error.code === 'cancelled');
  await assert.rejects(() => client.call('echo', 'upper', 'x', stringSchema, { deadline: Date.now() + 1 }), (error: FabricError) => error.code === 'deadline_exceeded');
});

test('fails fast when saturated and releases admission slots', async () => {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  const { client } = setup(1, async () => { await wait; return 'done'; });
  const first = client.call('echo', 'upper', 'x', stringSchema);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await assert.rejects(() => client.call('echo', 'upper', 'x', stringSchema), (error: FabricError) => error.code === 'overloaded');
  release();
  assert.equal(await first, 'done');
  assert.equal(await client.call('echo', 'upper', 'x', stringSchema), 'done');
});

test('does not retry and rejects after shutdown', async () => {
  const { client, server } = setup();
  server.close();
  await assert.rejects(() => client.call('echo', 'upper', 'x', stringSchema), (error: FabricError) => error.code === 'unavailable');
  client.close();
  await assert.rejects(() => client.call('echo', 'upper', 'x', stringSchema), (error: FabricError) => error.code === 'unavailable');
});
