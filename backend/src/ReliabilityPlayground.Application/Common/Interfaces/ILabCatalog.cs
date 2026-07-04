using ReliabilityPlayground.Domain.Labs;

namespace ReliabilityPlayground.Application.Common.Interfaces;

public interface ILabCatalog
{
    IReadOnlyList<LabDefinition> GetAll();
    LabDefinition? GetById(string id);
    LabDefinition? GetBySlug(string slug);
}
