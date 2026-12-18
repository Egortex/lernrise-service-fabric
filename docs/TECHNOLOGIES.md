# MeshHub: каталог технологий и направления развития микросервисов Lernrise

Статус: исследовательское предложение, не утвержденная архитектура. Источник: [MeshHub README](https://github.com/GenshIv/MeshHub/blob/master/README.md), [HTTP API](https://github.com/GenshIv/MeshHub/blob/master/docs/04-http-api.md), [конфигурация](https://github.com/GenshIv/MeshHub/blob/master/docs/05-configuration.md), [мониторинг](https://github.com/GenshIv/MeshHub/blob/master/docs/06-monitoring.md), [надежность](https://github.com/GenshIv/MeshHub/blob/master/docs/08-reliability.md), [безопасность](https://github.com/GenshIv/MeshHub/blob/master/docs/09-security.md). Анализ документации на 15.12.2026, без запуска benchmark и полного аудита кода.

## 1. Все 15 направлений из первоначального обзора

| Механизм | Что делает MeshHub | Применение в PFT-v2 | Критерий проверки |
|---|---|---|---|
| Service Registry | Реестр service_id/instance_id/address | Каталог экземпляров NestJS | Регистрация и удаление экземпляра |
| Service Discovery | Поиск по логическому имени | Адаптер Docker DNS или реестра, без жестких IP | Замена экземпляра без изменения клиента |
| Distributed Tracing | Группировка TraceID, не полноценное дерево spans | OpenTelemetry, W3C Trace Context через HTTP и AMQP | Родительские связи видны сквозь gateway, сервисы и broker |
| Service Topology | Направления обменов и карта в demo | Граф зависимостей из telemetry с частотой, ошибками и latency | Реальный вызов отражается на карте |
| Backpressure | Фиксированный массив in-flight слотов, 503 при заполнении | Ограничение конкурентности и bounded queues, отдельно по сервису | Нагрузка сверх лимита не вызывает OOM |
| Generation Binding | Поколения регистрации, 409 stale_generation, привязка poll | Lease/epoch для регистрации; fencing при записи только с проверкой на ресурсе | Старый heartbeat и unregister не меняют новое поколение |
| Service-to-Service RPC | Синхронный HTTP/JSON push, ответ в исходном POST | Типизированный вызов внутренних методов, прямой HTTP или существующий транспорт | Контрактные тесты, deadline и отмена |
| Service SDK | Go SDK с lifecycle и push handler | Общий TypeScript/NestJS модуль, transport adapters | Два сервиса используют одинаковый интерфейс |
| Health-aware Routing | Round Robin среди healthy instances | Readiness, исключение unhealthy, балансировка средствами платформы | Не направлять новые запросы в draining instance |
| Memory Budget | 512 MiB совокупно для очередей pub/sub, не для RPC | Лимиты байтов, payload и конкурентности для отчетов и презентаций | Память ограничена при крупных payload |
| Graceful Shutdown | Admission gate, bounded drain, SIGTERM | NestJS shutdown hooks, остановка приема, drain HTTP/AMQP | Нет новых задач после начала drain; незавершенные AMQP задачи корректно возвращаются |
| Service Authentication | Instance credentials и внешний HS256 JWT | IdP Client Credentials, проверка issuer/audience/exp/подписи и scopes | Подмена source и неверный audience отклоняются |
| Structured Logging | NDJSON, trace_id, source/destination, sanitized error | Единая схема логов и корреляция; без токенов и PII | Логи связываются с trace, секреты редактируются |
| Batch Requests | Параллельный fan-out через worker pool, порядок ответов сохранен | Ограниченный batch для чтения прав и метаданных | Лимит размера, отмена, явная частичная ошибка; без обещания транзакционности |
| Long Polling Pub/Sub | Очередь на экземпляр, at-most-once, 408 idle | Только необязательные уведомления; RabbitMQ остается backbone | Потеря уведомления не нарушает бизнес-инвариант |

## 2. Дополнительные механизмы, документированные MeshHub

| Механизм | Описание и адаптация |
|---|---|
| Message Envelope | message_id, parent_id, trace_id, workflow_id, source, destination, method, topic, type, timestamp, payload; для Lernrise добавить версию контракта, deadline и idempotency key там, где требуется. MessageID MeshHub не является дедупликацией. |
| Logical routing / direct push | Hub направляет HTTP POST на /meshhub/request; ответ возвращается в том же вызове. Для Lernrise предпочесть прямой data plane, посредник только при обосновании. |
| Typed error contract | Стабильные коды ошибок, различение validation, unavailable, timeout, cancellation, overload. Не смешивать бизнес-ошибки и transport errors. |
| Timeouts / cancellation | Дедлайн клиента и отдельный push timeout; отмена не гарантирует прекращение бизнес-операции. Передавать оставшийся бюджет времени. |
| Bounded fan-out | Предварительная валидация batch, параллельные legs, отмена siblings при ошибке. Уже выполненные эффекты не откатываются. |
| Topic subscriptions | Копия события каждому подписанному экземпляру; нет consumer groups. Частичная публикация явно возвращается (206). Для надежных событий использовать AMQP. |
| Bounded queues | 1000 событий на экземпляр; отказ при заполнении; лимиты числа сервисов/экземпляров. В Lernrise задавать лимиты на основе измерений. |
| CAS admission slots | Предварительно выделенный массив слотов в Go; в Node.js применять semaphore/admission limiter, не копировать реализацию Go механически. |
| HTTP connection pooling | Переиспользование соединений, контроль idle pool; измерять saturation и p99, не переносить benchmark цифры на Node.js. |
| Health probes | /health/live и /health/ready разделены; readiness отключается перед drain. |
| Prometheus metrics | Counters, gauges, histograms, ограниченная cardinality labels. Не помещать user_id/trace_id в labels. |
| Observability window | Ограниченный буфер, drop-oldest, счетчики retained/dropped. Только диагностика, не аудит. |
| Deviation detection | Эвристики исчезновения сервиса, изменения объема, интервалов и latency, задержек trace. Для Lernrise проверять false positives и SLO. |
| Monitoring signals | Опциональный sink, edge-triggered, quiet period; в текущей сборке без sink неактивен. Для надежных алертов использовать существующий мониторинг. |
| Credential lifecycle | ACTIVE/GRACE/EXPIRED/REVOKED; хеширование, ротация на уровне core (без HTTP API), отзыв. Хранилище MeshHub volatile; у Lernrise использовать IdP и управляемые секреты. |
| Auth phases | observe/protected/full; observe не проверяет токены. Не использовать observe в production для защищенных операций. |
| Principal binding | Идентичность из credential, сверка source и instance; отдельные права на destination/method — расширение Lernrise. |
| JWT transit | Передача токена получателю; в Lernrise избегать широкого pass-through, использовать audience-bound токены и минимальные scopes. |
| Admin protection | Fail-closed, отдельный admin secret, rate limits, body limits. Для Lernrise — RBAC, аудит, private network. |
| Startup configuration | Env > JSON > defaults, валидация, immutable startup config. Dynamic config — отдельное расширение. |
| Serialization | SilentJSON v2 и raw payload; специфично для Go. В TS использовать проверяемые схемы и измерять стоимость сериализации. |
| Testing / performance | Unit/integration, Go race detector, benchmarks, проверка payload и счетчиков; в Lernrise — contract, fault injection, load и race tests. |
| Delivery semantics | At-most-once, volatile state, нет ACK/retry/DLQ/replay. Таймаут не означает, что эффект не произошел. Не применять для результатов тестов, платежей, прав доступа и других критичных событий. |

## 3. Lernrise Service Fabric — отдельная концепция

Не fork MeshHub, не новый обязательный центральный proxy и не замена RabbitMQ. Это набор общих контрактов, библиотек и инфраструктурных адаптеров для NestJS-сервисов. Control plane отвечает за каталог, конфигурацию, политики и состояние; data plane — за прямые вызовы и события. Observability собирается вне критического пути. Использовать Docker DNS и существующий broker, если они уже решают задачу. Не вводить Kubernetes/Consul только ради реестра.

Предлагаемые компоненты: service-sdk (RPC, event context, typed errors, deadlines); registry adapter (Docker DNS/опциональный registry); resilience (bulkhead, circuit breaker, load shedding, bounded retries только для безопасных операций); identity adapter (существующий SSO/IdP); telemetry adapter (OpenTelemetry, Prometheus); topology dashboard. Дополнительные идеи, не подтвержденные как функции MeshHub: adaptive concurrency, priority scheduling, distributed control plane, dynamic config, policy engine, mTLS, token exchange, durable workflows, outbox/inbox и idempotency.

Пример: GraphQL gateway вызывает test-service через SDK, тот проверяет права через permission-service; SDK передает trace context и deadline. Результат теста сохраняется в MongoDB; надежная публикация события через RabbitMQ (outbox при необходимости), а не через volatile pub/sub. Сервисы не зависят от доступности dashboard. При недоступности control plane уже известные маршруты могут работать в пределах ограниченного TTL; безопасность не должна деградировать в fail-open.

## 4. План проверки и внедрения

1. Инвентаризировать фактические модули, transport, health, metrics, logging и auth в PFT-v2. Сверить с docs/архитектура-сервер.md, docs/METRICS_DOCUMENTATION.md, docs/logging-policy.md, docs/DEPLOYMENT.md. Не дублировать уже реализованное.
2. P0: унифицировать контекст вызова, ошибки, deadlines, tracing; пилот на двух сервисах без смены транспорта.
3. P1: ограничение нагрузки по сервису, readiness/drain, service identity; тесты отказов, stale generations, перегрузки и утечки секретов.
4. P1: topology dashboard на существующих метриках и spans, отдельно от аудита.
5. P2: оценить необходимость отдельного registry/control plane, динамических политик и расширенного SDK по результатам пилота.
6. P3: исследовать собственный протокол только при измеримой потребности.

Приемка: baseline и повторяемый нагрузочный тест с p50/p95/p99, error rate, CPU/RSS, queue depth; отсутствие регрессии бизнес-семантики; отказ telemetry не блокирует запросы; отказ одного сервиса не исчерпывает ресурсы остальных; критические события переживают сбой по выбранному AMQP контракту. Численные SLO согласовать после baseline. Миграция обратима через адаптер/feature flag. Никаких production изменений в рамках данного документа.

## 5. Инструкция для реализующей модели

Цель — уменьшить связанность и повысить диагностируемость/устойчивость PFT-v2, а не воспроизвести MeshHub. Сначала составить матрицу implemented/partial/missing с путями к коду и тестам. Для каждого отсутствующего механизма обосновать проблему, альтернативы, стоимость и критерии приемки. Использовать текущие NestJS, RabbitMQ, Redis, MongoDB и IdP там, где они достаточны. Не менять гарантии доставки и не вводить центральную точку отказа. Предлагать небольшие независимые PR с тестами и rollback. Отдельный Service Fabric остается гипотезой до подтверждения необходимости. Не копировать исходный код MeshHub без проверки лицензии (метаданные GitHub не указывают лицензию).
