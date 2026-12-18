
> Актуальный порядок и scope после baseline review: [EXECUTION_PLAN](EXECUTION_PLAN.md), [RELEASE_V0_1](RELEASE_V0_1.md). Исходный roadmap ниже сохранен как историческая карта направлений; при расхождении действует новый план после утверждения PR. AMQP и production registry не входят в обязательный v0.1.

# Roadmap реализации
Статус: proposed. Сохраняет исходные 12 направлений; приоритет не равен жесткой последовательности зависимостей. Перед P0 выполнить инвентаризацию PFT-v2 (#3).
| Этап | Компонент | Приоритет | Зависимости и критерий приемки |
|---|---|---|---|
| 1 | Service Registry + Heartbeat | P0 | Core contracts; lease TTL, register/deregister, stale generation rejected, expiry tests |
| 2 | TypeScript Service SDK | P0 | Core; typed API, runtime validation, transport SPI, contract tests |
| 3 | Service Discovery + Routing | P0 | 1/2; Docker DNS adapter допустим, healthy endpoint selection, TTL, failover tests |
| 4 | OpenTelemetry + Trace Context | P0 | 2; HTTP/AMQP propagation, correlated spans, bounded telemetry |
| 5 | Backpressure + Bulkhead | P1 | 2/3; bounded in-flight/bytes, overload error, isolation under load |
| 6 | Workload Identity через SSO | P1 | 2; Client Credentials, issuer/audience/scopes, rotation, negative tests |
| 7 | Service Topology Dashboard | P1 | 4; observed edges, latency/errors/health, bounded cardinality |
| 8 | Circuit Breaker + Deadline | P1 | 2/3/5; state machine, deadline propagation, fault tests |
| 9 | Dynamic Configuration | P2 | 2; schema/version, atomic local apply, rollback, stale config policy |
| 10 | Policy Engine | P2 | 6/9; deny by default, versioned rules, audit, negative tests |
| 11 | Distributed Control Plane | P2 | 1/3/9/10; HA/consensus ADR, lease consistency, partition and recovery tests |
| 12 | Custom Communication Protocol | P3 | 2/3; evidence of need, wire spec, compatibility, benchmark vs HTTP/gRPC |
## Порядок работ
P0: core и SDK contracts, registry/discovery SPI, существующий DNS, HTTP/AMQP pilot, OTel. Registry prototype может идти параллельно; production deployment отдельного registry только при доказанной необходимости. Deadline и минимальная service authentication обязательны уже в пилоте; расширенные breaker/identity на P1. P1: resilience, identity, topology. P2: config/policy/control plane при обосновании. P3: protocol research, не обязательный релиз. RabbitMQ сохраняется для durable events. Каждый этап — issue, PR, тесты, baseline и rollback. Связь с версионным ROADMAP.md: P0 v0.1, P1 v0.2–0.4, P2 v0.5, P3 v0.7; v0.6 runtime research и v1.0 stabilization остаются отдельными направлениями.