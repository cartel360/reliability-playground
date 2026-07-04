using MediatR;
using ReliabilityPlayground.Application.Common.Interfaces;
using ReliabilityPlayground.Application.DTOs;

namespace ReliabilityPlayground.Application.Labs.Queries;

public record GetLabsQuery : IRequest<IReadOnlyList<LabDto>>;

public class GetLabsQueryHandler(ILabCatalog catalog, IApplicationDbContext db)
    : IRequestHandler<GetLabsQuery, IReadOnlyList<LabDto>>
{
    public async Task<IReadOnlyList<LabDto>> Handle(GetLabsQuery request, CancellationToken cancellationToken)
    {
        var completed = db.LabProgress
            .Where(p => p.Completed)
            .Select(p => p.LabId)
            .ToHashSet();

        return catalog.GetAll()
            .Select(l => Map(l, completed.Contains(l.Id)))
            .OrderBy(l => l.Order)
            .ToList();
    }

    private static LabDto Map(Domain.Labs.LabDefinition lab, bool completed) =>
        new(
            lab.Id,
            lab.Title,
            lab.Slug,
            lab.Category.ToString(),
            lab.Order,
            lab.Description,
            lab.ProblemStatement,
            lab.PatternName,
            lab.PatternDescription,
            lab.AvailableFailures,
            lab.AvailablePatterns,
            lab.BlogUrl,
            lab.IsAvailable,
            completed);
}
