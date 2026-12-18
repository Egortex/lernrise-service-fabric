# Инвентаризация PFT-v2 и baseline пилота

Статус: **observed** для фактов исходного репозитория на `main` (`a6ad62f03a86913028167c63d051cfec929c1e62`), **proposed** для пилота. Инвентаризация выполнена без изменений в PFT-v2.

## Методика и границы

- Обследован исходный checkout `C:\Myin\_КОД\test_Nextjs` на ветке `main`.
- Evidence получен из структуры monorepo, `package.json` приложений и исходников bootstrap, RabbitMQ, SSO и метрик.
- Не запускались нагрузочные тесты и production-инфраструктура. Первое последовательное локальное измерение добавлено ниже; оно не заменяет нагрузочный baseline.
- LSF не заменяет RabbitMQ и не меняет существующую delivery semantics.

## Наблюдаемая топология

| Область | Состояние в PFT-v2 | Evidence |
|---|---|---|
| Monorepo | pnpm workspace с 10 приложениями и общими пакетами | `pnpm-workspace.yaml`, `apps/*` |
| Основной backend | NestJS `apps/server`; HTTP/GraphQL, MongoDB, Redis, RabbitMQ | `apps/server/package.json`, `apps/server/src/app.module.ts` |
| Тесты | NestJS `apps/micro_test`; потребляет `test_queue` | `apps/micro_test/src/main.ts` |
| Email | NestJS `apps/micro_email`; потребляет `mail_queue` | `apps/micro_email/src/bootstrap.ts` |
| Worker | NestJS `apps/micro_worker`; потребляет и публикует в `worker_queue` | `apps/micro_worker/src/bootstrap.ts`, `apps/micro_worker/src/jobs/jobs.module.ts` |
| Клиенты | Next.js `client`, Vite `presentation-app` и `sql-pro-lab` | `apps/client`, `apps/presentation-app`, `apps/sql-pro-lab` |
| Identity | JWT и OIDC-клиент для SSO в server; service/workload identity отсутствует | `apps/server/src/auth/strategies/jwt.strategy.ts`, `apps/server/src/auth/sso/sso-oidc.service.ts` |
| Метрики и логи | Prometheus `prom-client`, Winston/Loki; OpenTelemetry SDK и trace-context propagation не найдены | `apps/server/src/observability/metrics.service.ts`, `apps/micro_worker/src/observability/metrics.service.ts`, `apps/*/src/app.module.ts` |
| Discovery | Явного service registry/discovery не найдено; локальная связность задаётся конфигурацией/Docker DNS | `docker-compose.local.yml`, `docker-compose.prod.yml` |

## Коммуникации, которые нельзя менять молча

| Поток | Транспорт | Наблюдаемая семантика | Ограничение пилота |
|---|---|---|---|
| `server` → `micro_test` | NestJS RMQ, `test_queue` | durable queue; RPC через `ClientProxy.send()` | Не переводить на LSF и не менять подтверждения/повторы |
| `server` → `micro_email` | NestJS RMQ, `mail_queue` | durable queue | Не менять |
| `server` → `micro_worker` | NestJS RMQ, `worker_queue` | durable queue; worker публикует job-команды | Не менять |
| HTTP/GraphQL клиент → `server` | HTTP/GraphQL | существующий публичный API | Вне пилота |
| `server` → IdP | OIDC | пользовательская аутентификация и refresh-flow | Не использовать пользовательские токены как workload identity |

`RabbitmqService` в `apps/server/src/rabbitmq/rabbitmq.service.ts` создаёт RMQ-клиенты для `test_queue`, `mail_queue` и `worker_queue`; все очереди объявлены durable. Это подтверждает, что LSF может быть только дополнительным слоем для нового, изолированного пути.

## Пилот двух сервисов

### Выбор

1. **Provider: `micro_test`** — первый NestJS adapter target. Он уже является отдельным NestJS сервисом и изолирован от worker/email очередей.
2. **Consumer: новый `lsf-pilot-client`** — минимальный NestJS example в репозитории LSF, а не изменение `server` PFT-v2.

Такой состав проверяет TypeScript SDK, NestJS adapter и прямой RPC, не изменяя PFT-v2. `micro_test` подключается к LSF только в отдельном локальном/тестовом запуске после явного approval; production и существующий RMQ listener остаются без изменений. До реализации adapter-а пилот остаётся proposed.

### Контракт пилота

- Один read-only RPC метод `health` или `version` без записи в MongoDB/Redis и без публикации AMQP-событий.
- HTTP как стартовый transport; gRPC, registry и control plane не являются условиями пилота.
- Deadline передаётся явно; отмена и timeout возвращают типизированную ошибку.
- Конкурентность ограничена на consumer и provider; при перегрузке — fail fast без неограниченной очереди.
- В контекст передаются request/correlation ID; OpenTelemetry добавляется только после появления собственного adapter-а и его тестов.
- Никаких bearer token из пользовательского SSO; service identity — отдельная задача.

## Измеренный локальный baseline

Измерено **2026-12-18** без изменений PFT-v2, из контейнера `lernrise-local-server-1` в уже работающем локальном Docker Compose окружении. Node.js `v22.21.1`, Docker Engine `26.1.4`; MongoDB, Redis и RabbitMQ уже были запущены. Нагрузка — 30 прогревочных и 300 последовательных запросов на каждый сценарий. Значения включают клиентское измерение `performance.now()` и transport overhead; это не production SLO и не конкурентный load test.

| Сценарий | p50 | p95 | p99 | Mean | Min–max |
|---|---:|---:|---:|---:|---:|
| Direct HTTP: `GET micro_test:5001/` | 1.134 ms | 5.602 ms | 13.051 ms | 1.945 ms | 0.574–26.764 ms |
| Existing AMQP RPC: `myAvailableTests` через NestJS RMQ `test_queue` | 9.405 ms | 15.833 ms | 19.681 ms | 10.137 ms | 5.771–61.635 ms |

AMQP-сценарий использовал существующий handler `micro_test` с payload `{ userOne: { _id: "000000000000000000000000" }, page: 1, limit: 1 }`. Direct HTTP — его root health-like handler. Это разные бизнес-операции, поэтому таблица показывает порядок transport overhead, а не строгое функциональное сравнение. Для сопоставимого LSF-пилота нужен одинаковый read-only контракт `health`/`version` и повторяемая конкурентная нагрузка.

## Baseline и критерии приёмки

Перед сравнением запускается один и тот же сценарий на локальной Docker-инфраструктуре PFT-v2 и фиксируются версии Node, CPU/RAM, длительность прогрева, payload и число параллельных запросов.

| Метрика | Direct HTTP baseline | LSF pilot | Критерий |
|---|---:|---:|---|
| Успешные запросы | измерить | измерить | без потерь и дубликатов для read-only вызова |
| Latency p50/p95/p99 | измерить | измерить | LSF не хуже baseline более чем на согласованный budget; budget фиксируется до запуска |
| Ошибки/timeout | измерить | измерить | объяснимы, типизированы, без скрытых retry |
| In-flight и отказ при лимите | измерить | измерить | bounded; нет роста очереди/памяти при overload |
| RSS/CPU provider и consumer | измерить | измерить | зафиксированы для сравнения, без утечки при soak-тесте |
| Trace/correlation coverage | 0 или измерить | измерить | каждый пилотный вызов коррелируется после добавления telemetry |

Первичное измерение direct HTTP и AMQP выполнено (issue #17). Следующий шаг — одинаковый read-only контракт и конкурентный/soak сценарий; до него измеренные цифры не являются числовыми SLO.

Минимальный набор проверок: contract test SDK↔NestJS adapter, integration test provider/consumer, timeout/cancellation, overload, недоступный provider и повторный запуск provider.

## Rollback

1. Выключить feature flag/локальную конфигурацию LSF consumer.
2. Удалить LSF endpoint из тестовой конфигурации; RMQ listeners и очереди остаются без изменений.
3. Вернуться к прямому HTTP для пилотного read-only вызова.
4. Сохранить логи, метрики и результаты теста как evidence; никаких миграций данных или очередей не требуется.

## Решение после пилота

Переход к следующему этапу возможен только при выполнении критериев, отсутствии изменения RMQ delivery semantics и отдельном ADR для каждого из: service identity, registry и control plane. Отрицательный результат фиксируется как evidence и закрывает пилот без production-миграции.
