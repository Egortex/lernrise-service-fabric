# Исполнительный план LSF
Статус: proposed. Источник: PFT_V2_BASELINE.md. Номер этапа в названии issue задает рекомендуемый порядок, зависимости важнее номера. Исторические закрытые задачи не переоткрываются.

| Этап | Issue | Приоритет | Компонент | Зависимости (issue IDs) |
|---|---|---|---|---|
| 00 | [#1](https://github.com/Egortex/lernrise-service-fabric/issues/1) | DONE | Foundation | — |
| 01 | [#3](https://github.com/Egortex/lernrise-service-fabric/issues/3) | DONE | Inventory | 1 |
| 02 | [#4](https://github.com/Egortex/lernrise-service-fabric/issues/4) | DONE | Core + SDK | 3 |
| 03 | [#17](https://github.com/Egortex/lernrise-service-fabric/issues/17) | P0 | Comparable benchmark baseline | 3; parallel 4 |
| 04 | [#12](https://github.com/Egortex/lernrise-service-fabric/issues/12) | P0 | Discovery + Routing | 4 |
| 05 | [#5](https://github.com/Egortex/lernrise-service-fabric/issues/5) | P0 | HTTP + NestJS pilot | 4,12 |
| 06 | [#7](https://github.com/Egortex/lernrise-service-fabric/issues/7) | P0 | OpenTelemetry | 4,5 |
| 07 | [#16](https://github.com/Egortex/lernrise-service-fabric/issues/16) | P0 | Validation + release gate | 17,5,7 |
| 08 | [#6](https://github.com/Egortex/lernrise-service-fabric/issues/6) | P1 | Resilience | 4,5 |
| 09 | [#8](https://github.com/Egortex/lernrise-service-fabric/issues/8) | P1 | Workload Identity | 4,5 |
| 10 | [#11](https://github.com/Egortex/lernrise-service-fabric/issues/11) | P1 | Registry prototype | 4,12 |
| 11 | [#18](https://github.com/Egortex/lernrise-service-fabric/issues/18) | P1 | Topology Dashboard | 7 |
| 12 | [#19](https://github.com/Egortex/lernrise-service-fabric/issues/19) | P1 | AMQP adapter | 4,5 |
| 13 | [#13](https://github.com/Egortex/lernrise-service-fabric/issues/13) | P2 | Dynamic Config | 4 |
| 14 | [#14](https://github.com/Egortex/lernrise-service-fabric/issues/14) | P2 | Policy Engine | 8,13 |
| 15 | [#9](https://github.com/Egortex/lernrise-service-fabric/issues/9) | P2 | Distributed Control Plane | 11,13,14 |
| 16 | [#10](https://github.com/Egortex/lernrise-service-fabric/issues/10) | P3 | Distributed Runtime research | 9 or separate justification |
| 17 | [#15](https://github.com/Egortex/lernrise-service-fabric/issues/15) | P3 | Protocol research | 4,5,16 |

## Критический путь
#4 → #12 → #5 → #7 → #16; #17 параллельно #4, до #16. #11 prototype не блокирует пилот. #5 закрывается после локального integration gate, #16 после сравнительного benchmark: циклической зависимости нет. Production требует #8 и отдельного approval. Каждый issue — отдельный PR, evidence и rollback. Подробные технические задачи и DoD в связанных issues.

## Фазы
P0: рабочий локальный SDK и измеренный HTTP pilot. P1: расширенная resilience, identity, registry prototype, topology и AMQP. P2: config/policy/control plane при обосновании. P3: исследования, не обязательная реализация. Все исходные 12 направлений сохранены. Registry production не является P0. Deadline и базовый backpressure входят в P0, расширенные механизмы в P1.

## Уточнение #3
Первичные измерения выполнены 18.12.2026 (commit b9b20ed, комментарий #3). #4 завершена (commit c466430); #17 — одинаковый read-only handler/payload, конкурентный и soak benchmark, raw evidence, согласованные бюджеты. #16 — сравнение LSF с этим baseline. #3 и #4 закрыты; #17 выполняется параллельно с последующим этапом #12. Разные handlers не доказывают чистый transport overhead.

```mermaid
flowchart TD
 A["#4 Core SDK"] --> B["#12 Discovery"] --> C["#5 HTTP NestJS"] --> D["#7 Telemetry"] --> E["#16 Release gate"] --> F["v0.1.0"]
 G["#17 Comparable baseline"] --> E
```

## Детализация этапов P0 и P1
### #4 — [02] P0: Core Contracts и TypeScript SDK
#### Этап 02 · P0

#### Цель и зависимости
#3

#### Технические задачи и ожидаемый результат
Создать pnpm workspace, core/sdk/testing, CI lint/typecheck/build/test. Определить versioned envelope, service/method, requestId, correlation, deadline, transport/resolver SPI, runtime schemas, typed errors (invalid, unavailable, deadline, cancelled, overloaded, internal). Реализовать client/server dispatch, lifecycle, AbortSignal, bounded admission с освобождением слотов в finally, in-memory transport. Публичный API через exports, без NestJS и сетевых зависимостей core. Unit/contract: invalid payload, unknown method, cancellation, timeout, saturation, no hidden retry, concurrent calls, shutdown. Идеал: два in-memory сервиса через типизированный API, сборка чистого checkout, README с примером.

#### Definition of Done
- [x] Выполнены требования выше: framework-agnostic Core/SDK реализован в `c466430`.
- [x] Публичные контракты, ограничения, воспроизведение и rollback документированы в `README.md`.
- [x] Unit/contract tests и CI evidence: invalid payload, unknown method, cancellation, deadline, saturation, no retry и shutdown.
- [x] PR #20 связан с issue #4; production PFT не менялся.



### #17 — [03] P0: Исходный HTTP/AMQP baseline
Первичные измерения уже выполнены; остаток задачи — сопоставимый benchmark.
#### Этап 03 · P0

#### Цель и зависимости
#3; параллельно #4

#### Технические задачи и ожидаемый результат
Создать воспроизводимый benchmark harness, direct HTTP read-only endpoint с тем же payload/handler, что будущий LSF. Зафиксировать SHA, Node, CPU/RAM, warmup, длительность, concurrency, число повторов, p50/p95/p99, throughput, errors, RSS/CPU. До сравнения согласовать latency/throughput/resource budgets. RMQ request/reply измерять отдельным сценарием с отдельной семантикой; если недоступен, документировать blocker, не блокировать HTTP baseline. Сохранить команды, raw JSON/CSV и отчет. Не менять PFT production.

#### Definition of Done
- [ ] Выполнены требования выше (для закрытых исторических задач — см. evidence, не новый gate).
- [ ] Документированы публичные контракты, ограничения и способ воспроизведения.
- [ ] Для реализации: unit/contract/integration tests по применимости, CI evidence, негативные сценарии, rollback.
- [ ] PR связан с issue; не менять production PFT без отдельного approval.



### #12 — [04] P0: Service Discovery и Routing
#### Этап 04 · P0

#### Цель и зависимости
#4

#### Технические задачи и ожидаемый результат
Static resolver и Docker DNS adapter, logical names, bounded TTL cache, invalidation, round-robin для нескольких endpoints, readiness отдельно от DNS. Resolver SPI без обязательного registry. Тесты unknown service, expiry, address change, concurrent lookup, cache bound, unhealthy endpoint. Не повторять отправленный RPC при failover. Идеал: смена адреса без изменения бизнес-кода.

#### Definition of Done
- [ ] Выполнены требования выше (для закрытых исторических задач — см. evidence, не новый gate).
- [ ] Документированы публичные контракты, ограничения и способ воспроизведения.
- [ ] Для реализации: unit/contract/integration tests по применимости, CI evidence, негативные сценарии, rollback.
- [ ] PR связан с issue; не менять production PFT без отдельного approval.



### #5 — [05] P0: HTTP Transport и NestJS Adapter — локальный пилот
#### Этап 05 · P0

#### Цель и зависимости
#4, #12

#### Технические задачи и ожидаемый результат
Реализовать HTTP JSON transport client/server, validation, body limits, connection reuse, deadline/cancellation, typed error mapping; NestJS DI/module/decorator или эквивалентный API и graceful shutdown. Два локальных example-сервиса с health/version, без БД и RabbitMQ. Compose или воспроизводимый запуск, smoke/integration tests: success, malformed, unavailable, timeout, overload, restart, shutdown. PFT micro_test только после явного approval, без изменения RMQ. AMQP вынесен в отдельную задачу. Закрытие означает готовность локального пилота, а не benchmark/release; #16 проверяет его после завершения.

#### Definition of Done
- [ ] Выполнены требования выше (для закрытых исторических задач — см. evidence, не новый gate).
- [ ] Документированы публичные контракты, ограничения и способ воспроизведения.
- [ ] Для реализации: unit/contract/integration tests по применимости, CI evidence, негативные сценарии, rollback.
- [ ] PR связан с issue; не менять production PFT без отдельного approval.



### #7 — [06] P0: OpenTelemetry и Trace Context
#### Этап 06 · P0

#### Цель и зависимости
#4, #5

#### Технические задачи и ожидаемый результат
Инструментировать client/server spans, W3C traceparent/tracestate, correlation ID, duration/error metrics, structured log correlation. Ограничить cardinality, очереди и sampling; exporter failure не блокирует RPC. Проверить parent-child spans двух сервисов, malformed context, no secrets, collector outage. Интеграция с Prometheus/Winston/Loki без дублирования. Dashboard вынесен отдельно.

#### Definition of Done
- [ ] Выполнены требования выше (для закрытых исторических задач — см. evidence, не новый gate).
- [ ] Документированы публичные контракты, ограничения и способ воспроизведения.
- [ ] Для реализации: unit/contract/integration tests по применимости, CI evidence, негативные сценарии, rollback.
- [ ] PR связан с issue; не менять production PFT без отдельного approval.



### #16 — [07] P0: Валидация пилота и release gate v0.1.0
#### Этап 07 · P0

#### Цель и зависимости
#17, #5, #7

#### Технические задачи и ожидаемый результат
Сравнить одинаковые direct HTTP и LSF сценарии на одной среде; повторные прогоны, p50/p95/p99, throughput, CPU/RSS, errors, in-flight, soak, saturation. Проверить бюджеты #17, rollback, clean install, build, unit/contract/integration, docs и changelog. Не считать timeout доказательством отсутствия эффекта. Go/no-go с raw results; при провале исправить и повторить. Выпустить v0.1.0 только после gate и approval; локальный developer preview, не production.

#### Definition of Done
- [ ] Выполнены требования выше (для закрытых исторических задач — см. evidence, не новый gate).
- [ ] Документированы публичные контракты, ограничения и способ воспроизведения.
- [ ] Для реализации: unit/contract/integration tests по применимости, CI evidence, негативные сценарии, rollback.
- [ ] PR связан с issue; не менять production PFT без отдельного approval.



### #6 — [08] P1: Resilience — Backpressure, Bulkhead, Circuit Breaker
#### Этап 08 · P1

#### Цель и зависимости
#4, #5

#### Технические задачи и ожидаемый результат
Расширить admission по destination, bounded queue/bytes, breaker closed/open/half-open, drain, deadline propagation, retry opt-in только для безопасных операций с jitter и общим бюджетом. Тесты fairness, saturation, recovery, timeout, memory bound, graceful shutdown, fault injection. Идеал: отказ одного provider не истощает остальные ресурсы; метрики состояния и документация defaults.

#### Definition of Done
- [ ] Выполнены требования выше (для закрытых исторических задач — см. evidence, не новый gate).
- [ ] Документированы публичные контракты, ограничения и способ воспроизведения.
- [ ] Для реализации: unit/contract/integration tests по применимости, CI evidence, негативные сценарии, rollback.
- [ ] PR связан с issue; не менять production PFT без отдельного approval.



### #8 — [09] P1: Workload Identity через SSO
#### Цель и зависимости
#4, #5

#### Технические задачи и ожидаемый результат
Client Credentials provider, single-flight refresh, JWKS/signature/issuer/audience/expiry/scopes, source binding, deny by default, rotation; ADR trust model. Negative tests forged/expired/wrong audience, IdP outage. Production gate; no user JWT.

#### Definition of Done
- [ ] Реализованы требования или оформлен обоснованный go/no-go для исследования.
- [ ] Контракты, README, ограничения, воспроизводимые тесты и CI evidence.
- [ ] Негативные сценарии, rollback, отдельный PR; production только после approval.


## Остальные этапы P1–P3
### #11 — [10] P1: Service Registry + Heartbeat — прототип
#### Цель и зависимости
#4, #12

#### Технические задачи и ожидаемый результат
Registry SPI, register/renew/deregister, TTL, generation, stale rejection, deterministic clock, concurrent registration and restart tests. In-memory prototype; not mandatory for pilot. Generation is not fencing. Production after #9.

#### Definition of Done
- [ ] Реализованы требования или оформлен обоснованный go/no-go для исследования.
- [ ] Контракты, README, ограничения, воспроизводимые тесты и CI evidence.
- [ ] Негативные сценарии, rollback, отдельный PR; production только после approval.



### #18 — [11] P1: Service Topology Dashboard
#### Цель и зависимости
#7

#### Требования и Definition of Done
Построить observed service graph из spans/metrics, nodes/edges, RPS/errors/latency/health, временное окно и bounded cardinality. Не выдавать отсутствие spans за отсутствие связи. Dashboard с фильтрами, empty/stale states, access control. Тесты synthetic traces, exporter outage, high cardinality; demo двух сервисов.

#### Артефакты
Код, README/example, тесты, CI evidence, ограничения и rollback.

#### Связь
План v0.1 и последующих релизов; #2.

### #19 — [12] P1: AMQP Transport Adapter
#### Цель и зависимости
#4, #5

#### Требования и Definition of Done
Отдельный adapter для RabbitMQ: event envelope, publisher confirms, ACK/NACK, bounded prefetch, reconnect, DLQ policy, idempotency contract, trace propagation. Не менять PFT queues; at-least-once при соответствующей конфигурации, не exactly-once. Integration tests broker restart, duplicate, redelivery, poison message, shutdown. Документировать RPC vs events и outbox/inbox как отдельный паттерн.

#### Артефакты
Код, README/example, тесты, CI evidence, ограничения и rollback.

#### Связь
План v0.1 и последующих релизов; #2.

### #13 — [13] P2: Dynamic Configuration
#### Цель и зависимости
#4

#### Технические задачи и ожидаемый результат
Schema/version, snapshot, atomic local apply, last-known-good TTL, rollback, audit, watch/reconnect. Tests invalid/out-of-order config, partial update, outage. No secrets in public config.

#### Definition of Done
- [ ] Реализованы требования или оформлен обоснованный go/no-go для исследования.
- [ ] Контракты, README, ограничения, воспроизводимые тесты и CI evidence.
- [ ] Негативные сценарии, rollback, отдельный PR; production только после approval.



### #14 — [14] P2: Policy Engine
#### Цель и зависимости
#8, #13

#### Технические задачи и ожидаемый результат
Principal/action/resource/context, deny by default, versioned rules, deterministic decisions, audit, cache invalidation, fail closed. Compare OPA, ADR; tests deny precedence, stale rules, cross-tenant access.

#### Definition of Done
- [ ] Реализованы требования или оформлен обоснованный go/no-go для исследования.
- [ ] Контракты, README, ограничения, воспроизводимые тесты и CI evidence.
- [ ] Негативные сценарии, rollback, отдельный PR; production только после approval.



### #9 — [15] P2: Distributed Control Plane — ADR и условная реализация
#### Цель и зависимости
#11, #13, #14

#### Технические задачи и ожидаемый результат
Compare Docker DNS/Consul/KV; justify need. Registry/config/policy APIs, leases, consensus/storage ADR, partitions, recovery, auth, backup, observability. Implement only after approval. Data plane not synchronously dependent.

#### Definition of Done
- [ ] Реализованы требования или оформлен обоснованный go/no-go для исследования.
- [ ] Контракты, README, ограничения, воспроизводимые тесты и CI evidence.
- [ ] Негативные сценарии, rollback, отдельный PR; production только после approval.



### #10 — [16] P3: Distributed Runtime — исследование
#### Цель и зависимости
#9 или отдельное обоснование

#### Технические задачи и ожидаемый результат
Compare Temporal and schedulers; durable state, retry, idempotency, cancellation, ownership, recovery. ADR, go/no-go, experiment only if justified; no exactly-once.

#### Definition of Done
- [ ] Реализованы требования или оформлен обоснованный go/no-go для исследования.
- [ ] Контракты, README, ограничения, воспроизводимые тесты и CI evidence.
- [ ] Негативные сценарии, rollback, отдельный PR; production только после approval.



### #15 — [17] P3: Custom Communication Protocol — исследование
#### Цель и зависимости
#4, #5, #16

#### Технические задачи и ожидаемый результат
Compare HTTP/gRPC; wire spec framing/version/limits/serialization/correlation/cancellation/flow control/TLS. Fuzz, interop, benchmark. Implement only with evidence and approval.

#### Definition of Done
- [ ] Реализованы требования или оформлен обоснованный go/no-go для исследования.
- [ ] Контракты, README, ограничения, воспроизводимые тесты и CI evidence.
- [ ] Негативные сценарии, rollback, отдельный PR; production только после approval.



## Сводное пояснение к PR #20 — полный результат повторного рассмотрения Issue #3

Первичные числовые измерения HTTP и AMQP уже проведены 18 декабря 2026 года. В первоначальном плане ошибочно предполагалось, что они отсутствуют.

### Результаты измерений Direct HTTP vs Existing AMQP RPC

| Метрика | HTTP | AMQP |
|---|---:|---:|
| p50 | 1,134 мс | 9,405 мс |
| p95 | 5,602 мс | 15,833 мс |
| p99 | 13,051 мс | 19,681 мс |
| Средняя | 1,945 мс | 10,137 мс |
| Минимум | 0,574 мс | 5,771 мс |
| Максимум | 26,764 мс | 61,635 мс |

30 прогревочных и 300 последовательных запросов. Node.js v22.21.1, Docker Engine 26.1.4.

Источник: [комментарий с результатами измерений в Issue #3](https://github.com/Egortex/lernrise-service-fabric/issues/3#issuecomment-7842926078).

По медиане HTTP оказался быстрее примерно в 8,3 раза, однако это **не строгое сравнение транспортов**: HTTP обращался к корневому endpoint, а AMQP вызывал существующий обработчик myAvailableTests. Нельзя приписывать всю разницу транспорту.

Поэтому Issue #17 посвящена не повторению уже проведённого исследования, а подготовке воспроизводимого benchmark с одинаковыми обработчиками, payload, конкурентной нагрузкой и длительным soak-тестированием. AMQP измеряется отдельным сценарием с учетом его семантики; недоступность AMQP не блокирует HTTP baseline.

### Что содержится в PR

| Документ | Назначение |
|---|---|
| [EXECUTION_PLAN.md](EXECUTION_PLAN.md) | Детализация этапов P0–P3, зависимости, Definition of Done, критический путь |
| [RELEASE_V0_1.md](RELEASE_V0_1.md) | Матрица функциональности, структура пакетов, пример API, 17 критериев готовности |
| [PFT_V2_BASELINE.md](PFT_V2_BASELINE.md) | Фактические результаты измерений из коммита b9b20ed |

### Скорректированный порядок разработки

| Этап | Issue | Задача | Статус на 18.12.2026 |
|---|---|---|---|
| 00 | [#1](https://github.com/Egortex/lernrise-service-fabric/issues/1) | Архитектурный фундамент | Завершён |
| 01 | [#3](https://github.com/Egortex/lernrise-service-fabric/issues/3) | Инвентаризация и первичные измерения | Завершён |
| 02 | [#4](https://github.com/Egortex/lernrise-service-fabric/issues/4) | Core Contracts и TypeScript SDK | Завершён (`c466430`) |
| 03 | [#17](https://github.com/Egortex/lernrise-service-fabric/issues/17) | Сопоставимый benchmark | Параллельно |
| 04 | [#12](https://github.com/Egortex/lernrise-service-fabric/issues/12) | Discovery и Routing | Ожидает |
| 05 | [#5](https://github.com/Egortex/lernrise-service-fabric/issues/5) | HTTP Transport и NestJS Adapter | Ожидает |
| 06 | [#7](https://github.com/Egortex/lernrise-service-fabric/issues/7) | OpenTelemetry | Ожидает |
| 07 | [#16](https://github.com/Egortex/lernrise-service-fabric/issues/16) | Release Gate | Ожидает |

Issue #3 остается закрытой. Issue #17 предназначена для расширенного сопоставимого benchmark, который ещё предстоит выполнить. Это сохраняет последовательность разработки без создания дублирующей задачи.

**Core/SDK из Issue #4 завершён. Следующий критический этап — Issue #12; Issue #17 выполняется параллельно.** Отсутствие расширенных нагрузочных измерений не блокирует discovery/routing. Однако выпуск v0.1.0 блокируется до прохождения #16 с evidence из #17. Production требует отдельного security gate и approval.

Данный PR содержит документацию, а не реализацию SDK; новые нагрузочные тесты в рамках этого PR не проводились.
