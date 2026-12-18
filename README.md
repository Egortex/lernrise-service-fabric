# Lernrise Service Fabric (LSF)

Модульный Distributed Application Runtime для коммуникации, обнаружения, устойчивости, безопасности и наблюдаемости микросервисов. SDK-first, framework-agnostic core, TypeScript/NestJS adapter, прямой RPC, RabbitMQ и опциональный Control Plane. Не копия MeshHub. Статус: проектирование, код runtime пока отсутствует.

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


## Архитектура и границы релизов

LSF — модульная инфраструктура SDK-first. Data Plane выполняет прямые вызовы; опциональный Control Plane управляет состоянием, но не является обязательным посредником RPC. RabbitMQ сохраняется для надежных событий, IdP — для идентичности, OpenTelemetry — для телеметрии. Core независим от фреймворков и транспорта.

### v0.1.0 — Communication SDK

```mermaid
flowchart LR
  subgraph A["Consumer"]
    AL["Business logic"] --> AS["LSF SDK / Core"]
    AS --> AT["HTTP transport"]
  end
  subgraph B["Provider"]
    BT["HTTP transport"] --> BS["LSF SDK / RPC"]
    BS --> BL["NestJS adapter / handler"]
  end
  AT -->|"Direct RPC"| BT
  AS -.-> D["Static resolver / Docker DNS"]
  AS -.-> O["OpenTelemetry Collector"]
  BS -.-> O
```

Developer Preview: два независимых процесса, типизированный RPC, валидация, deadline/cancellation, ограниченная конкурентность, трассировка и воспроизводимый benchmark. Без обязательного Registry, Control Plane и AMQP. Только изолированный пилот; production требует отдельной проверки безопасности.

### Целевая архитектура

```mermaid
flowchart TB
  APP["Applications: PFT-v2 / Node-lite / other services"] --> SDK["TypeScript SDK / Framework adapters"]
  SDK --> CORE["Core: contracts / context / lifecycle"]
  subgraph DP["Data Plane"]
    CORE --> RPC["RPC Engine / Event Bus"]
    RPC --> DR["Discovery / Routing"]
    RPC --> RES["Resilience / Admission control"]
    RPC --> ID["Identity / Policy enforcement"]
    RPC --> TR["Transport SPI: HTTP / AMQP / optional gRPC"]
    RPC -.-> TEL["Telemetry / OpenTelemetry"]
  end
  TR --> PEER["Peer service SDK"]
  TR --> MQ["RabbitMQ"]
  ID -.-> SSO["Lernrise IdP"]
  subgraph CP["Optional Control Plane"]
    REG["Registry / Heartbeat"]
    CFG["Dynamic Configuration"]
    POL["Policy Engine"]
    HA["Replicated state / HA — research"]
  end
  REG -.-> DR
  CFG -.-> CORE
  POL -.-> ID
  HA -.-> REG
  TEL --> DASH["Topology Dashboard / Diagnostics"]
  TR -.-> PROTO["Custom protocol — research"]
  CORE -.-> WF["Distributed runtime — research"]
```

Пунктир — управляющие связи, телеметрия или перспективные расширения, а не обязательный путь RPC. При недоступности Control Plane применяются ограниченные TTL и last-known-good политики; безопасность не должна обходиться при отказе.

## Полное сравнение v0.1.0 и финальной версии

Каталог из **87 возможностей**. ✓ — обязательная возможность первого релиза или целевая возможность зрелой платформы; ◐ — базовая реализация; — — вне первого релиза; ◇ — перспектива/исследование, не обязательство v1.0. Это план, а не перечень реализованного кода. Release Gate — критерии приемки, а не отдельный runtime-компонент.

### Core и SDK

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 1 | Framework-agnostic Core | ✓ Обязательно | ✓ Цель |
| 2 | TypeScript SDK | ✓ Обязательно | ✓ Цель |
| 3 | Typed Service Contracts | ✓ Обязательно | ✓ Цель |
| 4 | Message Envelope | ✓ Обязательно | ✓ Цель |
| 5 | Runtime Validation | ✓ Обязательно | ✓ Цель |
| 6 | Lifecycle Management | ✓ Обязательно | ✓ Цель |
| 7 | Middleware Pipeline | ◐ Базовая | ✓ Цель |
| 8 | Typed Errors | ✓ Обязательно | ✓ Цель |

### Коммуникации

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 9 | RPC Engine | ✓ Обязательно | ✓ Цель |
| 10 | HTTP Transport | ✓ Обязательно | ✓ Цель |
| 11 | In-memory Transport | ✓ Обязательно | ✓ Цель |
| 12 | Transport SPI | ✓ Обязательно | ✓ Цель |
| 13 | AMQP Transport | — | ✓ Цель |
| 14 | gRPC Transport | — | ◇ Перспектива |
| 15 | WebSocket Transport | — | ◇ Перспектива |
| 16 | Batch RPC | — | ◇ Перспектива |
| 17 | Streaming RPC | — | ◇ Перспектива |
| 18 | Custom Protocol | — | ◇ Перспектива |

### Discovery и Routing

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 19 | Static Discovery | ✓ Обязательно | ✓ Цель |
| 20 | Docker DNS | ✓ Обязательно | ✓ Цель |
| 21 | Discovery Cache | ✓ Обязательно | ✓ Цель |
| 22 | Service Registry | — | ✓ Цель |
| 23 | Heartbeat / Lease TTL | — | ✓ Цель |
| 24 | Generation Binding | — | ✓ Цель |
| 25 | Round Robin | ✓ Обязательно | ✓ Цель |
| 26 | Advanced Load Balancing | — | ✓ Цель |
| 27 | Health-aware Routing | ◐ Базовая | ✓ Цель |
| 28 | External Discovery Adapters | — | ◇ Перспектива |

### Отказоустойчивость

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 29 | Timeout | ✓ Обязательно | ✓ Цель |
| 30 | Deadline Propagation | ✓ Обязательно | ✓ Цель |
| 31 | Cancellation | ✓ Обязательно | ✓ Цель |
| 32 | Backpressure | ◐ Базовая | ✓ Цель |
| 33 | Admission Control | ✓ Обязательно | ✓ Цель |
| 34 | Load Shedding | ◐ Базовая | ✓ Цель |
| 35 | Bulkhead | — | ✓ Цель |
| 36 | Circuit Breaker | — | ✓ Цель |
| 37 | Retry Policies | — | ✓ Цель |
| 38 | Memory Budget | — | ✓ Цель |
| 39 | Graceful Shutdown | ◐ Базовая | ✓ Цель |
| 40 | Adaptive Concurrency | — | ◇ Перспектива |
| 41 | Priority Scheduling | — | ◇ Перспектива |

### События

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 42 | Event Bus | — | ✓ Цель |
| 43 | Publish / Subscribe | — | ✓ Цель |
| 44 | Event Versioning | — | ✓ Цель |
| 45 | ACK / NACK / Confirms | — | ✓ Цель |
| 46 | Dead Letter Queue | — | ✓ Цель |
| 47 | Idempotency Contracts | — | ✓ Цель |
| 48 | Outbox / Inbox | — | ◇ Перспектива |

### Безопасность

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 49 | Input / Body Limits | ✓ Обязательно | ✓ Цель |
| 50 | Workload Identity | — | ✓ Цель |
| 51 | OAuth Client Credentials | — | ✓ Цель |
| 52 | JWT / JWKS Verification | — | ✓ Цель |
| 53 | Service Authorization | — | ✓ Цель |
| 54 | Policy Engine | — | ✓ Цель |
| 55 | Token Exchange | — | ◇ Перспектива |
| 56 | mTLS | — | ◇ Перспектива |
| 57 | Security Audit | — | ✓ Цель |

### Наблюдаемость

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 58 | OpenTelemetry | ✓ Обязательно | ✓ Цель |
| 59 | Distributed Tracing | ✓ Обязательно | ✓ Цель |
| 60 | Trace Context | ✓ Обязательно | ✓ Цель |
| 61 | Metrics | ◐ Базовая | ✓ Цель |
| 62 | Structured Logging | ◐ Базовая | ✓ Цель |
| 63 | Sampling / Bounded Export | ◐ Базовая | ✓ Цель |
| 64 | Service Topology | — | ✓ Цель |
| 65 | Dashboard | — | ✓ Цель |
| 66 | SLI / SLO Monitoring | — | ◇ Перспектива |
| 67 | Anomaly Detection | — | ◇ Перспектива |

### Управление

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 68 | Static Configuration | ✓ Обязательно | ✓ Цель |
| 69 | Dynamic Configuration | — | ✓ Цель |
| 70 | Configuration Rollback | — | ✓ Цель |
| 71 | Distributed Control Plane | — | ◇ Перспектива |
| 72 | High Availability | — | ◇ Перспектива |
| 73 | Distributed Coordination | — | ◇ Перспектива |

### Интеграция и тестирование

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 74 | NestJS Adapter | ✓ Обязательно | ✓ Цель |
| 75 | Other Framework Adapters | — | ◇ Перспектива |
| 76 | Unit / Contract Tests | ✓ Обязательно | ✓ Цель |
| 77 | Integration Tests | ✓ Обязательно | ✓ Цель |
| 78 | Benchmark Harness | ✓ Обязательно | ✓ Цель |
| 79 | Fault Injection | ◐ Базовая | ✓ Цель |
| 80 | Chaos Testing | — | ◇ Перспектива |
| 81 | CI/CD | ✓ Обязательно | ✓ Цель |

### Distributed Runtime

| № | Возможность | v0.1.0 | Финал |
|---:|---|---|---|
| 82 | Workflow Engine | — | ◇ Перспектива |
| 83 | Durable Execution | — | ◇ Перспектива |
| 84 | Distributed Scheduler | — | ◇ Перспектива |
| 85 | Distributed Locks | — | ◇ Перспектива |
| 86 | Fencing Tokens | — | ◇ Перспектива |
| 87 | Saga Orchestration | — | ◇ Перспектива |

## Release Gate v0.1.0

Критический путь: #4 → #12 → #5 → #7 → #16; #17 выполняется параллельно. Первичные измерения #3 не заменяют сопоставимый benchmark. Перед выпуском: чистая сборка, CI, рабочий HTTP RPC между процессами, discovery, validation, typed errors, deadline/cancellation, bounded concurrency, отсутствие скрытых retry, сквозная трассировка и изоляция отказа exporter, fault/load/soak tests, сравнение с baseline, graceful shutdown, документация, CHANGELOG, rollback и отчет Go/No-Go. Бюджеты производительности согласуются до сравнительных измерений.

Связанные решения: [Issue #3](https://github.com/Egortex/lernrise-service-fabric/issues/3), [PR #20](https://github.com/Egortex/lernrise-service-fabric/pull/20). Исследовательские возможности не блокируют стабильный v1.0; их реализация требует отдельных ADR и доказанной необходимости.
