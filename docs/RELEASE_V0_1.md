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

## Матрица возможностей
| Компонент | v0.1 | Результат |
|---|---|---|
| Core / SDK | обязательно | контракты, lifecycle, typed API |
| RPC / Transport SPI | обязательно | dispatch и сменные транспорты |
| HTTP / NestJS | обязательно | прямой RPC, DI и handlers |
| Discovery / Routing | обязательно | static/Docker DNS, выбор endpoint |
| Runtime validation | обязательно | вход и выход проверяются схемами |
| Typed errors | обязательно | единый каталог ошибок |
| Deadline / Cancellation | обязательно | ограничение ожидания, AbortSignal |
| Basic backpressure | обязательно | bounded in-flight, fail fast |
| OpenTelemetry | обязательно | spans, metrics, correlation |
| Registry | опциональный прототип | не блокирует выпуск |
| AMQP / Identity / Control Plane | позже | отдельные этапы |

## Предлагаемая структура
```text
packages/
  core/ sdk/ rpc/ discovery/ routing/
  transport-http/ adapter-nestjs/ telemetry/ testing/
examples/
  direct-rpc/ nestjs-pilot/
benchmarks/
tests/
docs/
.github/workflows/
package.json
pnpm-workspace.yaml
pnpm-lock.yaml
CHANGELOG.md
README.md
```
Создавать пакеты только при реальной ответственности. #4 ideal: два независимых логических сервиса через in-memory transport, без HTTP, NestJS, RabbitMQ. Core не зависит от framework/network. Versioned envelope, requestId, correlationId, deadline, resolver/transport SPI, schema validation, client/server dispatch, lifecycle, admission slots released in finally, exports/types. CI build/lint/typecheck/tests.

## Проверяемый чек-лист выпуска
- [x] SDK устанавливается и собирается из чистого checkout (этап #4; CI `pnpm install --frozen-lockfile`, lint/typecheck/build/test)
- [ ] Два независимых сервиса взаимодействуют через HTTP
- [ ] Static Discovery и Docker DNS работают
- [x] Некорректные запросы отклоняются (этап #4, in-memory contract tests)
- [x] Ошибки стандартизированы и типизированы (этап #4)
- [x] Deadline и Cancellation работают (этап #4, cooperative semantics)
- [x] Количество параллельных запросов ограничено (этап #4, in-memory admission)
- [x] Нет скрытых автоматических повторов (этап #4)
- [ ] Сквозная OpenTelemetry-трассировка работает
- [ ] Отказ провайдера корректно обрабатывается
- [ ] Отказ telemetry exporter не блокирует RPC
- [ ] Нагрузочные тесты пройдены
- [ ] Сравнение с сопоставимым Direct HTTP baseline проведено
- [x] Корректное завершение core client/server проверено (этап #4; network graceful shutdown — этап #5)
- [ ] CI проходит
- [ ] Документация, примеры и CHANGELOG готовы
- [ ] Отчет Go/No-Go подготовлен

## Baseline evidence
Первичные измерения #3: HTTP p50 1.134, p95 5.602, p99 13.051 ms; AMQP p50 9.405, p95 15.833, p99 19.681 ms. Разные handlers, последовательная нагрузка; не SLO и не доказательство чистого overhead. См. [baseline](PFT_V2_BASELINE.md). #17 — сопоставимый baseline, #16 — release comparison. Числовые бюджеты согласовать до сравнения.
