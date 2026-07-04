using MediatR;
using ReliabilityPlayground.Application.Common.Interfaces;
using ReliabilityPlayground.Application.DTOs;

namespace ReliabilityPlayground.Application.Labs.Queries;

public record GetProgressQuery(string UserId = "default") : IRequest<ProgressDto>;

public class GetProgressQueryHandler(ILabCatalog catalog, IApplicationDbContext db)
    : IRequestHandler<GetProgressQuery, ProgressDto>
{
    public async Task<ProgressDto> Handle(GetProgressQuery request, CancellationToken cancellationToken)
    {
        var labs = catalog.GetAll().Where(l => l.IsAvailable).ToList();
        var progress = db.LabProgress.Where(p => p.UserId == request.UserId).ToList();
        var completedIds = progress.Where(p => p.Completed).Select(p => p.LabId).ToHashSet();

        var recent = db.SimulationSessions
            .Where(s => s.UserId == request.UserId)
            .OrderByDescending(s => s.UpdatedAt)
            .Take(5)
            .AsEnumerable()
            .Select(s =>
            {
                var lab = labs.FirstOrDefault(l => l.Id == s.LabId);
                return new RecentSimulationDto(
                    s.LabId,
                    lab?.Title ?? s.LabId,
                    s.Status.ToString(),
                    s.UpdatedAt);
            })
            .ToList();

        var nextLab = labs
            .OrderBy(l => l.Order)
            .FirstOrDefault(l => !completedIds.Contains(l.Id));

        return new ProgressDto(
            labs.Count,
            completedIds.Count,
            progress.Sum(p => p.Attempts),
            labs.Count == 0 ? 0 : (double)completedIds.Count / labs.Count * 100,
            recent,
            nextLab?.Id);
    }
}
