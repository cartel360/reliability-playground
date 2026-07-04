using Microsoft.AspNetCore.SignalR;

namespace ReliabilityPlayground.Api.Hubs;

public class SimulationHub : Hub
{
    public async Task JoinLab(string labId) =>
        await Groups.AddToGroupAsync(Context.ConnectionId, $"lab-{labId}");

    public async Task LeaveLab(string labId) =>
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"lab-{labId}");

    public async Task BroadcastEvent(string labId, object simulationEvent) =>
        await Clients.Group($"lab-{labId}").SendAsync("SimulationEvent", simulationEvent);

    public async Task BroadcastState(string labId, object state) =>
        await Clients.Group($"lab-{labId}").SendAsync("SimulationState", state);
}
