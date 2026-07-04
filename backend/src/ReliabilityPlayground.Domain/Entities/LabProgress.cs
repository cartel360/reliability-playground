namespace ReliabilityPlayground.Domain.Entities;

public class LabProgress
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = "default";
    public string LabId { get; set; } = string.Empty;
    public bool Completed { get; set; }
    public bool PatternEnabled { get; set; }
    public int Attempts { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
