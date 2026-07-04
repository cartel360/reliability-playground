using MediatR;
using ReliabilityPlayground.Application.Common.Interfaces;
using ReliabilityPlayground.Application.DTOs;

namespace ReliabilityPlayground.Application.Labs.Queries;

public record GetRoadmapQuery : IRequest<IReadOnlyList<RoadmapCategoryDto>>;

public class GetRoadmapQueryHandler(ILabCatalog catalog, IApplicationDbContext db)
    : IRequestHandler<GetRoadmapQuery, IReadOnlyList<RoadmapCategoryDto>>
{
    public async Task<IReadOnlyList<RoadmapCategoryDto>> Handle(GetRoadmapQuery request, CancellationToken cancellationToken)
    {
        var completed = db.LabProgress
            .Where(p => p.Completed)
            .Select(p => p.LabId)
            .ToHashSet();

        return catalog.GetAll()
            .GroupBy(l => l.Category)
            .OrderBy(g => g.Key)
            .Select(g => new RoadmapCategoryDto(
                g.Key.ToString(),
                g.Key.ToString().ToLowerInvariant(),
                g.OrderBy(l => l.Order)
                    .Select(l => new RoadmapLabDto(
                        l.Id,
                        l.Title,
                        l.Slug,
                        completed.Contains(l.Id),
                        l.IsAvailable))
                    .ToList()))
            .ToList();
    }
}
