using MediatR;
using ReliabilityPlayground.Application.DTOs;

namespace ReliabilityPlayground.Application.Challenges.Queries;

public record GetChallengesQuery : IRequest<IReadOnlyList<ChallengeDto>>;

public class GetChallengesQueryHandler : IRequestHandler<GetChallengesQuery, IReadOnlyList<ChallengeDto>>
{
    private static readonly ChallengeDto[] Challenges =
    [
        new(
            "double-charge",
            "Customers Charged Twice",
            "During a network timeout, your payment service retried the charge request. Customers were billed twice for the same order.",
            ["Transactions", "Outbox", "Saga", "Distributed Lock", "Idempotency", "Retry Policy"],
            "Idempotency",
            "Duplicate charges happen when retries create new side effects. Idempotency keys ensure the same logical operation is processed only once, even across retries.",
            "idempotency"),
        new(
            "partial-order",
            "Partial Order State",
            "An order was created and inventory reserved, but payment failed. The order remained in a broken state with inventory locked.",
            ["Transactions", "Outbox", "Saga", "Distributed Lock", "Idempotency", "Retry Policy"],
            "Saga",
            "Distributed operations across services need compensating actions. A Saga orchestrates forward steps and rollback when any step fails.",
            "saga-pattern"),
        new(
            "lost-event",
            "Order Saved, Event Lost",
            "The order was persisted to the database but the Kafka publish failed. Downstream services never received the order event.",
            ["Transactions", "Outbox", "Saga", "Distributed Lock", "Idempotency", "Retry Policy"],
            "Outbox",
            "The Outbox pattern atomically saves business data and outbound events in the same transaction, then reliably publishes them later.",
            "outbox-pattern"),
        new(
            "duplicate-invoice",
            "Invoices Generated Four Times",
            "Four application servers all ran the same scheduled billing job simultaneously, creating duplicate invoices.",
            ["Transactions", "Outbox", "Saga", "Distributed Lock", "Idempotency", "Retry Policy"],
            "Distributed Lock",
            "Only one instance should execute a critical scheduled job. A distributed lock ensures exclusive access across servers.",
            "distributed-locks")
    ];

    public Task<IReadOnlyList<ChallengeDto>> Handle(GetChallengesQuery request, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<ChallengeDto>>(Challenges);
}
