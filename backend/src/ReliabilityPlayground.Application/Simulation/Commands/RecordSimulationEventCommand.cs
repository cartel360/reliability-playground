using MediatR;
using ReliabilityPlayground.Application.Common.Interfaces;
using ReliabilityPlayground.Application.DTOs;
using ReliabilityPlayground.Domain.Entities;
using ReliabilityPlayground.Domain.Enums;

namespace ReliabilityPlayground.Application.Simulation.Commands;

public record RecordSimulationEventCommand(
    Guid SessionId,
    string EventType,
    string Message,
    string? SourceNode = null,
    string? TargetNode = null,
    string Severity = "info",
    string? Metadata = null) : IRequest<SimulationEventDto>;

public class RecordSimulationEventCommandHandler(IApplicationDbContext db)
    : IRequestHandler<RecordSimulationEventCommand, SimulationEventDto>
{
    public async Task<SimulationEventDto> Handle(RecordSimulationEventCommand request, CancellationToken cancellationToken)
    {
        var session = db.SimulationSessions.FirstOrDefault(s => s.Id == request.SessionId)
            ?? throw new KeyNotFoundException($"Session '{request.SessionId}' not found.");

        var evt = new SimulationEvent
        {
            Id = Guid.NewGuid(),
            SessionId = session.Id,
            EventType = request.EventType,
            Message = request.Message,
            SourceNode = request.SourceNode,
            TargetNode = request.TargetNode,
            Severity = request.Severity,
            Metadata = request.Metadata,
            Timestamp = DateTime.UtcNow
        };

        db.Add(evt);
        session.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        return new SimulationEventDto(
            evt.Id, evt.EventType, evt.Message, evt.SourceNode, evt.TargetNode,
            evt.Severity, evt.Timestamp, evt.Metadata);
    }
}

public record UpdateSimulationCommand(
    Guid SessionId,
    SimulationStatus? Status = null,
    bool? PatternEnabled = null,
    string? ActiveFailure = null,
    double? Speed = null,
    bool? MarkCompleted = null) : IRequest<SimulationSessionDto>;

public class UpdateSimulationCommandHandler(IApplicationDbContext db)
    : IRequestHandler<UpdateSimulationCommand, SimulationSessionDto>
{
    public async Task<SimulationSessionDto> Handle(UpdateSimulationCommand request, CancellationToken cancellationToken)
    {
        var session = db.SimulationSessions.FirstOrDefault(s => s.Id == request.SessionId)
            ?? throw new KeyNotFoundException($"Session '{request.SessionId}' not found.");

        if (request.Status.HasValue) session.Status = request.Status.Value;
        if (request.PatternEnabled.HasValue) session.PatternEnabled = request.PatternEnabled.Value;
        if (request.ActiveFailure is not null) session.ActiveFailure = request.ActiveFailure;
        if (request.Speed.HasValue) session.Speed = request.Speed.Value;
        session.UpdatedAt = DateTime.UtcNow;

        if (request.MarkCompleted == true)
        {
            var progress = db.LabProgress
                .FirstOrDefault(p => p.LabId == session.LabId && p.UserId == session.UserId);

            if (progress is null)
            {
                progress = new LabProgress
                {
                    Id = Guid.NewGuid(),
                    LabId = session.LabId,
                    UserId = session.UserId,
                    Completed = true,
                    PatternEnabled = session.PatternEnabled,
                    CompletedAt = DateTime.UtcNow
                };
                db.Add(progress);
            }
            else
            {
                progress.Completed = true;
                progress.PatternEnabled = session.PatternEnabled;
                progress.CompletedAt = DateTime.UtcNow;
                progress.UpdatedAt = DateTime.UtcNow;
            }
        }

        await db.SaveChangesAsync(cancellationToken);

        return StartSimulationCommandHandler.Map(session);
    }
}
