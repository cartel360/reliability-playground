namespace ReliabilityPlayground.Domain.Enums;

public enum FailureType
{
    CrashApplication,
    KillDatabase,
    LoseNetwork,
    DelayMessages,
    DuplicateMessages,
    DropEvents,
    OutOfOrderDelivery,
    RedisFailure,
    KafkaFailure,
    Deadlock,
    HighLatency,
    QueueOverflow,
    MessageReplay,
    ClockDrift
}
