using MediatR;
using ReliabilityPlayground.Application.Common.Interfaces;
using ReliabilityPlayground.Application.DTOs;

namespace ReliabilityPlayground.Application.Labs.Queries;

public record GetLabBySlugQuery(string Slug) : IRequest<LabDto?>;

public class GetLabBySlugQueryHandler(ILabCatalog catalog, IApplicationDbContext db)
    : IRequestHandler<GetLabBySlugQuery, LabDto?>
{
    public async Task<LabDto?> Handle(GetLabBySlugQuery request, CancellationToken cancellationToken)
    {
        var lab = catalog.GetBySlug(request.Slug);
        if (lab is null) return null;

        var completed = db.LabProgress.Any(p => p.LabId == lab.Id && p.Completed);

        return new LabDto(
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
}
