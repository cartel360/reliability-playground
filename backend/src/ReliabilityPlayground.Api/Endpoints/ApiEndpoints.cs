using MediatR;
using ReliabilityPlayground.Application.Challenges.Queries;
using ReliabilityPlayground.Application.Labs.Queries;
using ReliabilityPlayground.Application.Simulation.Commands;
using ReliabilityPlayground.Domain.Enums;

namespace ReliabilityPlayground.Api.Endpoints;

public static class ApiEndpoints
{
    public static void MapApiEndpoints(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        api.MapGet("/labs", async (IMediator mediator) =>
            Results.Ok(await mediator.Send(new GetLabsQuery())));

        api.MapGet("/labs/{slug}", async (string slug, IMediator mediator) =>
        {
            var lab = await mediator.Send(new GetLabBySlugQuery(slug));
            return lab is null ? Results.NotFound() : Results.Ok(lab);
        });

        api.MapGet("/roadmap", async (IMediator mediator) =>
            Results.Ok(await mediator.Send(new GetRoadmapQuery())));

        api.MapGet("/progress", async (IMediator mediator, string? userId) =>
            Results.Ok(await mediator.Send(new GetProgressQuery(userId ?? "default"))));

        api.MapGet("/challenges", async (IMediator mediator) =>
            Results.Ok(await mediator.Send(new GetChallengesQuery())));

        api.MapPost("/simulations", async (StartSimulationRequest req, IMediator mediator) =>
            Results.Ok(await mediator.Send(new StartSimulationCommand(req.LabId, req.UserId ?? "default"))));

        api.MapPost("/simulations/{sessionId:guid}/events", async (
            Guid sessionId, RecordEventRequest req, IMediator mediator) =>
            Results.Ok(await mediator.Send(new RecordSimulationEventCommand(
                sessionId, req.EventType, req.Message, req.SourceNode,
                req.TargetNode, req.Severity ?? "info", req.Metadata))));

        api.MapPatch("/simulations/{sessionId:guid}", async (
            Guid sessionId, UpdateSimulationRequest req, IMediator mediator) =>
            Results.Ok(await mediator.Send(new UpdateSimulationCommand(
                sessionId,
                req.Status is not null ? Enum.Parse<SimulationStatus>(req.Status) : null,
                req.PatternEnabled,
                req.ActiveFailure,
                req.Speed,
                req.MarkCompleted))));
    }
}

public record StartSimulationRequest(string LabId, string? UserId);
public record RecordEventRequest(string EventType, string Message, string? SourceNode, string? TargetNode, string? Severity, string? Metadata);
public record UpdateSimulationRequest(string? Status, bool? PatternEnabled, string? ActiveFailure, double? Speed, bool? MarkCompleted);
