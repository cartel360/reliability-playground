using ReliabilityPlayground.Application.Common.Interfaces;
using ReliabilityPlayground.Domain.Entities;
using ReliabilityPlayground.Domain.Labs;
using ReliabilityPlayground.Domain.Enums;

namespace ReliabilityPlayground.Infrastructure.Labs;

public class LabCatalog : ILabCatalog
{
    private static readonly LabDefinition[] Labs =
    [
        new("idempotency", "Idempotency", "idempotency", LabCategory.Foundations, 1,
            "Learn how duplicate requests can cause double processing and how idempotency keys prevent it.",
            "A payment API receives the same charge request multiple times due to client retries. Without protection, each retry creates a new payment.",
            "Idempotency Key",
            "Store a unique key per logical operation. If the same key arrives again, return the original result instead of reprocessing.",
            ["DuplicateMessages", "HighLatency", "LoseNetwork"],
            ["Idempotency Key"],
            "https://billyokeyo.dev/posts/idempotency-explained/", true),

        new("race-conditions", "Race Conditions", "race-conditions", LabCategory.Foundations, 2,
            "See what happens when two concurrent requests modify shared state without coordination.",
            "Two users attempt to purchase the last item in inventory simultaneously. Without synchronization, inventory can go negative.",
            "Database Lock / Optimistic Concurrency",
            "Use pessimistic locks or version-based optimistic concurrency to ensure only one transaction wins.",
            ["HighLatency", "Deadlock"],
            ["Database Lock", "Optimistic Concurrency"],
            "https://billyokeyo.dev/posts/race-conditions-explained/", true),

        new("transactions", "Database Transactions", "transactions", LabCategory.Foundations, 3,
            "Understand ACID transactions and what happens when a multi-step operation fails midway.",
            "A money transfer debits one account then credits another. If the process crashes after debit, money disappears.",
            "Database Transaction",
            "Wrap related operations in a transaction. On failure, all changes roll back atomically.",
            ["CrashApplication", "KillDatabase", "Deadlock"],
            ["Database Transaction"],
            "https://billyokeyo.dev/posts/database-transactions-explained/", true),

        new("isolation-levels", "Isolation Levels", "isolation-levels", LabCategory.Foundations, 4,
            "Explore dirty reads, non-repeatable reads, and phantom reads across isolation levels.",
            "Two transactions read and write the same data concurrently. The isolation level determines what anomalies are possible.",
            "Serializable Isolation",
            "Higher isolation levels prevent more anomalies but reduce concurrency. Choose based on consistency needs.",
            ["Deadlock", "HighLatency"],
            ["Read Uncommitted", "Read Committed", "Repeatable Read", "Serializable"],
            "https://billyokeyo.dev/posts/database-transactions-explained/", true),

        new("distributed-locks", "Distributed Locks", "distributed-locks", LabCategory.Reliability, 5,
            "Prevent duplicate work when multiple servers run the same scheduled job.",
            "Four servers all execute a billing job at midnight. Without coordination, invoices are generated four times.",
            "Redis Distributed Lock",
            "Acquire an exclusive lock before running critical work. Only the lock holder proceeds.",
            ["RedisFailure", "CrashApplication", "ClockDrift"],
            ["Redis Lock"],
            "https://billyokeyo.dev/posts/why-your-django-app-needs-redis-and-celery-in-production/", true),

        new("retry-policies", "Retry Policies", "retry-policies", LabCategory.Reliability, 6,
            "Handle transient failures with exponential backoff and jitter.",
            "An external API occasionally returns 503 errors. Naive immediate retries can overwhelm the service.",
            "Exponential Backoff with Jitter",
            "Retry with increasing delays and randomization to avoid thundering herds.",
            ["HighLatency", "LoseNetwork", "CrashApplication"],
            ["Exponential Backoff", "Circuit Breaker"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", false),

        new("circuit-breakers", "Circuit Breakers", "circuit-breakers", LabCategory.Reliability, 7,
            "Stop calling failing services to prevent cascading failures.",
            "A downstream service is down. Continued requests pile up, exhausting threads and causing system-wide failure.",
            "Circuit Breaker",
            "Open the circuit after failures threshold. Fail fast and periodically test recovery.",
            ["CrashApplication", "HighLatency", "QueueOverflow"],
            ["Circuit Breaker"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", false),

        new("rate-limiting", "Rate Limiting", "rate-limiting", LabCategory.Reliability, 8,
            "Protect services from overload by limiting request rates.",
            "A burst of traffic overwhelms your API. Without limits, response times degrade for all users.",
            "Token Bucket / Sliding Window",
            "Reject or queue excess requests to maintain stable performance under load.",
            ["QueueOverflow", "HighLatency"],
            ["Token Bucket", "Sliding Window"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", false),

        new("outbox-pattern", "Outbox Pattern", "outbox-pattern", LabCategory.DistributedSystems, 9,
            "Reliably publish events even when the message broker is temporarily unavailable.",
            "An order is saved but the Kafka publish fails. The event is lost and downstream services never know.",
            "Transactional Outbox",
            "Write events to an outbox table in the same DB transaction. A background publisher delivers them reliably.",
            ["KafkaFailure", "CrashApplication", "DropEvents"],
            ["Transactional Outbox"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", true),

        new("saga-pattern", "Saga Pattern", "saga-pattern", LabCategory.DistributedSystems, 10,
            "Coordinate distributed transactions with compensating actions.",
            "Order placement spans Order, Inventory, Payment, and Shipping services. Shipping fails leaving partial state.",
            "Saga Orchestration",
            "Execute steps sequentially. On failure, run compensating transactions to undo completed steps.",
            ["CrashApplication", "LoseNetwork", "HighLatency"],
            ["Choreography Saga", "Orchestration Saga"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", true),

        new("cqrs", "CQRS", "cqrs", LabCategory.DistributedSystems, 11,
            "Separate read and write models for optimized query performance.",
            "Complex joins on a single database make read queries slow under load.",
            "Command Query Responsibility Segregation",
            "Write to an optimized command model. Project to a denormalized read model for fast queries.",
            ["HighLatency", "KillDatabase"],
            ["CQRS with Projections"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", true),

        new("event-driven", "Event-Driven Architecture", "event-driven", LabCategory.DistributedSystems, 12,
            "Decouple services through asynchronous event propagation.",
            "Services call each other directly, creating tight coupling and cascading failures.",
            "Event Broker",
            "Publish domain events to a broker. Services subscribe and react independently.",
            ["DropEvents", "OutOfOrderDelivery", "DuplicateMessages"],
            ["Event Broker", "Pub/Sub"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", true),

        new("kafka", "Kafka", "kafka", LabCategory.Messaging, 13,
            "Understand partitioned logs, consumer groups, and at-least-once delivery.",
            "Events must be processed in order within a partition while scaling consumers horizontally.",
            "Consumer Groups",
            "Partition topics for ordering. Consumer groups distribute load while maintaining per-partition order.",
            ["KafkaFailure", "DuplicateMessages", "OutOfOrderDelivery"],
            ["Consumer Groups", "Idempotent Consumers"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", false),

        new("load-balancing", "Load Balancing", "load-balancing", LabCategory.Scaling, 17,
            "Distribute traffic across multiple server instances.",
            "A single server handles all requests. Adding instances requires distributing load evenly.",
            "Load Balancer",
            "Route requests using round-robin, least connections, or consistent hashing.",
            ["CrashApplication", "HighLatency"],
            ["Round Robin", "Consistent Hashing"],
            "https://billyokeyo.dev/posts/building-scalable-backend-systems/", false),
    ];

    public IReadOnlyList<LabDefinition> GetAll() => Labs;

    public LabDefinition? GetById(string id) => Labs.FirstOrDefault(l => l.Id == id);

    public LabDefinition? GetBySlug(string slug) => Labs.FirstOrDefault(l => l.Slug == slug);
}
