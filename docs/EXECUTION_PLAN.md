# Исполнительный план LSF
Статус: proposed. Источник: PFT_V2_BASELINE.md. Номер этапа в названии issue задает рекомендуемый порядок, зависимости важнее номера. Исторические закрытые задачи не переоткрываются.

| Этап | Issue | Приоритет | Компонент | Зависимости (issue IDs) |
|---|---|---|---|---|
| 00 | [#1](https://github.com/Egortex/lernrise-service-fabric/issues/1) | DONE | Foundation | — |
| 01 | [#3](https://github.com/Egortex/lernrise-service-fabric/issues/3) | DONE | Inventory | 1 |
| 02 | [#4](https://github.com/Egortex/lernrise-service-fabric/issues/4) | P0 | Core + SDK | 3 |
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
Первичные измерения выполнены 18.12.2026 (commit b9b20ed, комментарий #3). #17 — одинаковый read-only handler/payload, конкурентный и soak benchmark, raw evidence, согласованные бюджеты. #16 — сравнение LSF с этим baseline. #3 закрыта; #4 следующая, #17 параллельно. Разные handlers не доказывают чистый transport overhead.

```mermaid
flowchart TD
 A["#4 Core SDK"] --> B["#12 Discovery"] --> C["#5 HTTP NestJS"] --> D["#7 Telemetry"] --> E["#16 Release gate"] --> F["v0.1.0"]
 G["#17 Comparable baseline"] --> E
```
