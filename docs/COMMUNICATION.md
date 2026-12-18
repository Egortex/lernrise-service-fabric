# Коммуникация
RPC: service + method, typed request/response, runtime schema validation, deadline/cancellation, stable transport errors. HTTP первый адаптер, gRPC после обоснования. AMQP — надежные события с publisher confirms, ACK после обработки, DLQ по политике, idempotency. Не смешивать уведомление и команду. Envelope: version, messageId, trace context, source, destination, method/topic, timestamp, deadline, payload, optional idempotencyKey. Не помещать секреты в логи. Batch — bounded parallelism, порядок результатов, явные частичные ошибки, не транзакция.
```ts
// Проектируемый API
await fabric.service<PermissionService>('permission-service').checkAccess({userId, resourceId});
await fabric.events.publish('test.completed', {testId, userId, score});
```
Transport SPI отделяет сериализацию, discovery и invocation. Long polling только для необязательных volatile уведомлений, не замена RabbitMQ.