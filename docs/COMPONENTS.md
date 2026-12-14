# Компоненты
| Package | Ответственность |
|---|---|
| core | Контракты, lifecycle, context |
| rpc | Типизированные запросы, ошибки, deadline |
| events | Publish/subscribe, delivery contract |
| transport-http/grpc/amqp | Адаптеры транспорта |
| registry/discovery | Lease, heartbeat, resolution |
| resilience | Admission, bulkhead, breaker |
| identity | Workload identity, token provider |
| policy | Проверка разрешений на service/method |
| telemetry | OTel, metrics, logs |
| config | Валидация и версии конфигурации |
| testing | Contract/fault/load harness |
| adapter-nestjs | DI, decorators, lifecycle |
| apps/control-plane | Опциональное управление |
| apps/dashboard | Топология, диагностика |
| protocol | Экспериментальный сетевой протокол |
Структура packages/apps/examples/benchmarks/docs. Core не импортирует NestJS или конкретный broker. Зависимости направлены к интерфейсам core. Публичные контракты версионируются.