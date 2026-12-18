# LSF v0.1.0 — первый рабочий релиз
Статус: proposed developer preview, не production-ready. Цель: два независимых сервиса взаимодействуют через типизированный SDK и прямой HTTP без обязательного registry, broker или control plane.

## Scope
Core contracts, TypeScript SDK, HTTP JSON transport, NestJS adapter, static/Docker DNS discovery, routing, runtime validation, typed errors, deadline/cancellation, bounded concurrency, correlation, W3C Trace Context/OpenTelemetry, examples, CI, benchmark. Registry prototype опционален. AMQP, расширенный breaker/bulkhead, SSO workload identity, dashboard, dynamic config, policy, control plane и custom protocol вне обязательного scope. Production запрещен до identity/security gate и approval.

## Архитектура
```mermaid
flowchart LR
 A[Consumer + SDK] -->|HTTP RPC| B[Provider + NestJS adapter]
 A --> D[Static resolver / Docker DNS]
 A --> O[OTel Collector]
 B --> O
```
## Предлагаемый API (не реализован)
```ts
const fabric = createFabric({
  service: 'pilot-client',
  transport: httpTransport(),
  discovery: staticDiscovery({'micro-test':'http://provider:3001'}),
  resilience:{timeout:3000,maxConcurrency:100}
});
const result = await fabric.service<TestService>('micro-test').health();
await fabric.close();
```
API names/defaults provisional; compile-time typing не заменяет runtime validation. Provider регистрирует read-only health/version с schema. SDK не повторяет запросы автоматически. Deadline ограничивает ожидание, cancellation cooperative; timeout не гарантирует отсутствия side effect.

## Deliverables
Workspace core/sdk/discovery/routing/rpc/transport-http/adapter-nestjs/telemetry/testing по необходимости, package exports/types, reproducible lockfile, two-service example, local compose or documented commands, API guide, error catalog, CHANGELOG, test and benchmark report. Не создавать пустые пакеты. CI clean install/build/lint/typecheck/unit/contract/integration. Security baseline: input/body limits, no secrets in logs, isolated local network, no public exposure.

## Release gate
#4/#12/#5/#7/#17/#16 completed with evidence. Same handler/payload direct HTTP vs LSF, environment pinned, budgets agreed before comparison, raw repeated measurements p50/p95/p99, throughput, errors, RSS/CPU, in-flight, soak and overload. Tests: success, malformed input, unknown method, deadline, cancellation, unavailable provider, restart, saturation, shutdown, trace propagation and collector outage. No hidden retries, bounded resources, rollback demonstrated. No arbitrary numeric SLO before baseline. Go/no-go report; tag/release only after approval. No production PFT changes; micro_test local integration optional and separately approved. Negative result blocks release until corrected or scope explicitly revised.
