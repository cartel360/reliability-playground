using ReliabilityPlayground.Domain.Entities;

namespace ReliabilityPlayground.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    IQueryable<LabProgress> LabProgress { get; }
    IQueryable<SimulationSession> SimulationSessions { get; }
    IQueryable<SimulationEvent> SimulationEvents { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
    void Add<T>(T entity) where T : class;
}
