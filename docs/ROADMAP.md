
> Актуальный порядок и scope после baseline review: [EXECUTION_PLAN](EXECUTION_PLAN.md), [RELEASE_V0_1](RELEASE_V0_1.md). Исходный roadmap ниже сохранен как историческая карта направлений; при расхождении действует новый план после утверждения PR. AMQP и production registry не входят в обязательный v0.1.

# Roadmap
| Версия | Результат | Gate |
|---|---|---|
| v0.1 | Core, SDK, HTTP/AMQP, NestJS pilot | Два сервиса, contract tests, baseline |
| v0.2 | Backpressure, bulkhead, breaker, deadlines | Fault/load tests, bounded memory |
| v0.3 | OTel, metrics, topology | Сквозные spans, telemetry failure isolation |
| v0.4 | Workload identity, policies | Negative auth tests, rotation |
| v0.5 | Optional control plane | Доказанная потребность, HA/TTL ADR |
| v0.6 | Distributed runtime: workflow, scheduling, coordination | Сравнение с Temporal/готовыми системами |
| v0.7 | Protocol research | Измеримая потребность, wire spec, compatibility |
| v1.0 | Стабильные API, adapters, operations | SLO, security review, migration/rollback |
Версии ориентировочные; telemetry и security baseline нужны уже в пилоте. Не считать этап завершенным без тестов. Сначала инвентаризация PFT-v2, затем обратимый пилот; отдельные issues и PR.