using ReliabilityPlayground.Domain.Enums;

namespace ReliabilityPlayground.Domain.Labs;

public record LabDefinition(
    string Id,
    string Title,
    string Slug,
    LabCategory Category,
    int Order,
    string Description,
    string ProblemStatement,
    string PatternName,
    string PatternDescription,
    string[] AvailableFailures,
    string[] AvailablePatterns,
    string BlogUrl,
    bool IsAvailable = true);
