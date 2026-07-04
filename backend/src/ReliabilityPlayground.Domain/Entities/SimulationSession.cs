using ReliabilityPlayground.Domain.Enums;

namespace ReliabilityPlayground.Domain.Entities;

public class SimulationSession
{
    public Guid Id { get; set; }
    public string LabId { get; set; } = string.Empty;
    public string UserId { get; set; } = "default";
    public SimulationStatus Status { get; set; } = SimulationStatus.Idle;
    public bool PatternEnabled { get; set; }
    public string? ActiveFailure { get; set; }
    public double Speed { get; set; } = 1.0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<SimulationEvent> Events { get; set; } = [];
}

public class SimulationEvent
{
    public Guid Id { get; set; }
    public Guid SessionId { get; set; }
    public SimulationSession Session { get; set; } = null!;
    public string EventType { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string? SourceNode { get; set; }
    public string? TargetNode { get; set; }
    public string Severity { get; set; } = "info";
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string? Metadata { get; set; }
}
