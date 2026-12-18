# Сравнение
| Решение | Модель | Что перенять | Ограничение для LSF |
|---|---|---|---|
| [MeshHub](https://github.com/GenshIv/MeshHub) | Центральный Go HTTP hub | Registry, generation, bounded admission, topology | Volatile at-most-once, дополнительный hop |
| [Dapr](https://docs.dapr.io/) | Runtime/sidecar | Building blocks, pluggable components | Дополнительный runtime |
| [Moleculer](https://moleculer.services/) | Node service broker | Typed service abstractions, middleware, discovery | Framework conventions |
| [Istio](https://istio.io/) | Service mesh | Traffic policy, identity, telemetry | Операционная сложность |
| [Linkerd](https://linkerd.io/) | Kubernetes mesh | mTLS, proxy metrics | Kubernetes-centric |
| [Consul](https://developer.hashicorp.com/consul) | Registry/discovery и mesh | Health, catalog, config | Отдельная инфраструктура |
| [Envoy](https://www.envoyproxy.io/) | L7 proxy | xDS, load balancing | Не application runtime |
| [NATS](https://nats.io/) | Messaging | Subjects, request/reply | Core и JetStream имеют разные гарантии |
| LSF (проект) | SDK + optional control plane | Прямой RPC, AMQP, OTel, IdP | Пока не реализован |
Сравнение концептуальное, не benchmark и не аудит актуальных версий. Предпочитать готовые компоненты при достаточной функциональности.