namespace ReliabilityPlayground.Application.DTOs;

public record LabDto(
    string Id,
    string Title,
    string Slug,
    string Category,
    int Order,
    string Description,
    string ProblemStatement,
    string PatternName,
    string PatternDescription,
    string[] AvailableFailures,
    string[] AvailablePatterns,
    string BlogUrl,
    bool IsAvailable,
    bool Completed);

public record RoadmapCategoryDto(
    string Name,
    string Slug,
    IReadOnlyList<RoadmapLabDto> Labs);

public record RoadmapLabDto(
    string Id,
    string Title,
    string Slug,
    bool Completed,
    bool IsAvailable);

public record ProgressDto(
    int TotalLabs,
    int CompletedLabs,
    int TotalAttempts,
    double CompletionPercentage,
    IReadOnlyList<RecentSimulationDto> RecentSimulations,
    string? RecommendedNextLabId);

public record RecentSimulationDto(
    string LabId,
    string LabTitle,
    string Status,
    DateTime Timestamp);

public record SimulationEventDto(
    Guid Id,
    string EventType,
    string Message,
    string? SourceNode,
    string? TargetNode,
    string Severity,
    DateTime Timestamp,
    string? Metadata);

public record SimulationSessionDto(
    Guid Id,
    string LabId,
    string Status,
    bool PatternEnabled,
    string? ActiveFailure,
    double Speed,
    IReadOnlyList<SimulationEventDto> Events);

public record ChallengeDto(
    string Id,
    string Title,
    string Scenario,
    string[] Choices,
    string CorrectChoice,
    string Explanation,
    string LabId);
