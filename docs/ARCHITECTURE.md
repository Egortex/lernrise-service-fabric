# Архитектура
```mermaid
flowchart TD
 CP["Optional Control Plane: Registry / Config / Policy"]
 A["Service A + SDK"] <-->|Direct RPC| B["Service B + SDK"]
 A --> MQ["RabbitMQ"]
 MQ --> B
 CP -.-> A
 CP -.-> B
 IDP["SSO / IdP"] --> A
 IDP --> B
 A --> OT["OpenTelemetry Collector"]
 B --> OT
 OT --> D["Metrics / Traces / Topology"]
```
Control plane не находится на обязательном пути RPC. Discovery сначала Docker DNS; отдельный registry только при необходимости. Кэш маршрутов с TTL, политика fail-closed для безопасности. Data plane — прямой HTTP/gRPC и AMQP. Telemetry асинхронна и ограничена ресурсами. MeshHub отличается центральным HTTP push hub; LSF допускает такой адаптер лишь как эксперимент.
```mermaid
sequenceDiagram
 participant G as Gateway
 participant T as Test Service
 participant P as Permission Service
 participant M as MongoDB
 participant Q as RabbitMQ
 G->>T: RPC + trace + deadline
 T->>P: checkAccess
 P-->>T: decision
 T->>M: persist result + outbox
 T-->>G: result
 T->>Q: publish via outbox relay
```
Outbox — предлагаемый паттерн, требует проверки транзакционной конфигурации MongoDB. Не утверждение о текущей реализации.