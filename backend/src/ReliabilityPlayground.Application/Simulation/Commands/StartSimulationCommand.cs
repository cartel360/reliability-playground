using MediatR;
using ReliabilityPlayground.Application.Common.Interfaces;
using ReliabilityPlayground.Application.DTOs;
using ReliabilityPlayground.Domain.Entities;
using ReliabilityPlayground.Domain.Enums;

namespace ReliabilityPlayground.Application.Simulation.Commands;

public record StartSimulationCommand(string LabId, string UserId = "default") : IRequest<SimulationSessionDto>;

public class StartSimulationCommandHandler(IApplicationDbContext db, ILabCatalog catalog)
    : IRequestHandler<StartSimulationCommand, SimulationSessionDto>
{
    public async Task<SimulationSessionDto> Handle(StartSimulationCommand request, CancellationToken cancellationToken)
    {
        if (catalog.GetById(request.LabId) is null)
            throw new KeyNotFoundException($"Lab '{request.LabId}' not found.");

        var session = new SimulationSession
        {
            Id = Guid.NewGuid(),
            LabId = request.LabId,
            UserId = request.UserId,
            Status = SimulationStatus.Running,
            UpdatedAt = DateTime.UtcNow
        };

        db.Add(session);

        var progress = db.LabProgress
            .FirstOrDefault(p => p.LabId == request.LabId && p.UserId == request.UserId);

        if (progress is null)
        {
            progress = new LabProgress
            {
                Id = Guid.NewGuid(),
                LabId = request.LabId,
                UserId = request.UserId,
                Attempts = 1
            };
            db.Add(progress);
        }
        else
        {
            progress.Attempts++;
            progress.UpdatedAt = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(cancellationToken);

        return Map(session);
    }

    internal static SimulationSessionDto Map(SimulationSession session) =>
        new(
            session.Id,
            session.LabId,
            session.Status.ToString(),
            session.PatternEnabled,
            session.ActiveFailure,
            session.Speed,
            session.Events.Select(e => new SimulationEventDto(
                e.Id, e.EventType, e.Message, e.SourceNode, e.TargetNode,
                e.Severity, e.Timestamp, e.Metadata)).ToList());
}
