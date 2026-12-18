# Lernrise Service Fabric (LSF)

> v0.1.0 developer preview: этап #4 реализует только framework-agnostic in-memory Core/SDK. HTTP, NestJS, discovery и telemetry появятся в следующих issues.

Модульный Distributed Application Runtime для коммуникации, обнаружения, устойчивости, безопасности и наблюдаемости микросервисов. SDK-first, framework-agnostic core, TypeScript/NestJS adapter, прямой RPC, RabbitMQ и опциональный Control Plane. Не копия MeshHub.

## Core/SDK: запуск и пример

Требуется Node.js 22+ и pnpm 10. Из чистого checkout:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
```

`@lernrise/fabric-core` не имеет NestJS и сетевых зависимостей. Он даёт versioned request envelope, `FabricError`, `FabricClient`/`FabricServer`, resolver и in-memory transport.

```ts
import {
  FabricClient, FabricServer, InMemoryResolver, stringSchema,
} from '@lernrise/fabric-sdk';

const server = new FabricServer('echo', {
  upper: {
    request: stringSchema,
    response: stringSchema,
    handler: (value) => value.toUpperCase(),
  },
});

const resolver = new InMemoryResolver();
resolver.register('echo', server);
const client = new FabricClient(resolver);
const reply = await client.call('echo', 'upper', 'hello', stringSchema);
// "HELLO"
```

### Контракт и ограничения #4

- Envelope v1: `service`, `method`, `requestId`, опциональный `correlationId`, абсолютный `deadline`, payload.
- Ошибки: `invalid`, `unavailable`, `deadline_exceeded`, `cancelled`, `overloaded`, `internal`.
- Runtime validation выполняется методом `Schema.parse()` на request и response. Compile-time типизация не заменяет validation.
- Deadline и `AbortSignal` cooperative: timeout/отмена не доказывают отсутствие side effect на provider.
- Admission ограничен `maxConcurrency` (по умолчанию 100), перегрузка завершается сразу. Слот освобождается в `finally`.
- Повторов нет: один `client.call()` отправляет одну попытку. `InMemoryResolver` — тестовый transport, не discovery и не network adapter.
- `close()` запрещает новые вызовы. In-flight handler не прерывается принудительно и должен сам уважать `context.signal`.

Rollback: удалить workspace packages и root manifests из коммита #4; PFT-v2 и его delivery semantics не меняются.

## Документация
- [VISION](docs/VISION.md)
- [ARCHITECTURE](docs/ARCHITECTURE.md)
- [TECHNOLOGIES](docs/TECHNOLOGIES.md)
- [COMPONENTS](docs/COMPONENTS.md)
- [COMPARISON](docs/COMPARISON.md)
- [COMMUNICATION](docs/COMMUNICATION.md)
- [RELIABILITY](docs/RELIABILITY.md)
- [SECURITY](docs/SECURITY.md)
- [OBSERVABILITY](docs/OBSERVABILITY.md)
- [ROADMAP](docs/ROADMAP.md)
- [USE_CASES](docs/USE_CASES.md)
- [TESTING](docs/TESTING.md)
- [ADR 0001](docs/adr/0001-sdk-first.md)
- [AGENTS](AGENTS.md)

История: [PFT-v2 PR #104](https://github.com/Egortex/PFT-v2/pull/104), [Issue #105](https://github.com/Egortex/PFT-v2/issues/105).

## Детальное проектирование
- [Структура монорепозитория](docs/REPOSITORY_STRUCTURE.md)
- [Roadmap реализации: 12 компонентов](docs/IMPLEMENTATION_ROADMAP.md)
- [Инвентаризация PFT-v2 и baseline пилота](docs/PFT_V2_BASELINE.md)

## Исполнительный план
- [Исполнительный план](docs/EXECUTION_PLAN.md)
- [Релиз v0.1.0](docs/RELEASE_V0_1.md)
