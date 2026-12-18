# Предполагаемая структура монорепозитория
Статус: proposed. Это целевая структура, не список реализованных пакетов. Создавать каталоги по мере реализации.
```text
lernrise-service-fabric/
  packages/
    core/                 # contracts, context, lifecycle, errors
    sdk/                  # public TypeScript API
    registry/             # leases, heartbeat, generation
    discovery/            # resolver SPI, caching
    routing/              # selection, load balancing
    rpc/                  # invocation, deadlines
    events/               # publish/subscribe contracts
    transport-http/
    transport-grpc/
    transport-amqp/
    resilience/           # backpressure, bulkhead, breaker
    identity/             # workload credentials, verification
    policy/               # authorization decisions
    telemetry/            # OTel, metrics, structured logs
    config/               # versioned dynamic configuration
    adapter-nestjs/       # DI, decorators, lifecycle
    testing/              # contract and fault harness
    protocol/             # experimental wire protocol
  apps/
    control-plane/        # optional registry/config/policy APIs
    dashboard/            # topology and diagnostics
  examples/
    direct-rpc/
    rabbitmq-events/
    nestjs-pilot/
  tests/
    integration/
    e2e/
    security/
    chaos/
  benchmarks/
  infra/
    docker/
    otel/
  docs/
    adr/
    ROADMAP.md
    IMPLEMENTATION_ROADMAP.md
    REPOSITORY_STRUCTURE.md
  .github/workflows/
  package.json
  pnpm-workspace.yaml
  tsconfig.base.json
  README.md
  AGENTS.md
```
Внутри пакета: src/, tests/, package.json, tsconfig.json, README.md; публичный API через src/index.ts и exports. Core не зависит от транспорта, NestJS или приложений. SDK композиционно связывает интерфейсы core с адаптерами; приложения зависят от пакетов, не наоборот. Registry хранит membership, discovery разрешает logical name, routing выбирает endpoint. Control plane опционален; RPC не проходит через него. Protocol экспериментален и не становится обязательной зависимостью. Предлагаемый toolchain: pnpm workspaces, TypeScript project references, Vitest, ESLint, GitHub Actions; выбор версий и сборщика — отдельный ADR. Не создавать пустые пакеты заранее. Начальный вертикальный срез: core, sdk, transport-http, adapter-nestjs, testing и example; AMQP и telemetry в пилоте. Независимое версионирование или lockstep — решить до публикации.