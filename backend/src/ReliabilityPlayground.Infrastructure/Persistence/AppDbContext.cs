using Microsoft.EntityFrameworkCore;
using ReliabilityPlayground.Application.Common.Interfaces;
using ReliabilityPlayground.Domain.Entities;

namespace ReliabilityPlayground.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IApplicationDbContext
{
    public DbSet<LabProgress> LabProgressSet => Set<LabProgress>();
    public DbSet<SimulationSession> SimulationSessionSet => Set<SimulationSession>();
    public DbSet<SimulationEvent> SimulationEventSet => Set<SimulationEvent>();

    IQueryable<LabProgress> IApplicationDbContext.LabProgress => LabProgressSet;
    IQueryable<SimulationSession> IApplicationDbContext.SimulationSessions => SimulationSessionSet;
    IQueryable<SimulationEvent> IApplicationDbContext.SimulationEvents => SimulationEventSet;

    void IApplicationDbContext.Add<T>(T entity) => Add(entity);

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<LabProgress>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.UserId, e.LabId }).IsUnique();
        });

        modelBuilder.Entity<SimulationSession>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasMany(e => e.Events).WithOne(e => e.Session).HasForeignKey(e => e.SessionId);
        });

        modelBuilder.Entity<SimulationEvent>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.SessionId);
        });
    }
}
