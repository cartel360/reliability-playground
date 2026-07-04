"use client";

import { useCallback, useRef, useState } from "react";
import {
  useNodesState, useEdgesState, addEdge, type Connection, type Node, type Edge,
} from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { ExplorerSidebar } from "@/components/explorer/ExplorerSidebar";
import { ExplorerCanvas } from "@/components/explorer/ExplorerCanvas";
import { ExplorerLogPanel } from "@/components/explorer/ExplorerLogPanel";
import { ExplorerScenarioBanner } from "@/components/explorer/ExplorerScenarioBanner";
import { ResizableBottomPanel } from "@/components/lab/ResizableBottomPanel";
import { useExplorerStore } from "@/stores/explorer-store";
import { useFlowTheme } from "@/lib/use-flow-theme";
import { explorerTemplates } from "@/lib/explorer-templates";
import { explorerScenarios, type ExplorerScenario } from "@/lib/explorer-scenarios";
import { simulateArchitecture } from "@/lib/explorer-simulator";
import { Play, RotateCcw, Square } from "lucide-react";

const componentPalette = [
  { type: "service", label: "Client", icon: "client" },
  { type: "service", label: "API", icon: "api" },
  { type: "service", label: "Load Balancer", icon: "api" },
  { type: "database", label: "Database", icon: "database" },
  { type: "cache", label: "Redis", icon: "cache" },
  { type: "broker", label: "Kafka", icon: "kafka" },
  { type: "broker", label: "RabbitMQ", icon: "broker" },
  { type: "worker", label: "Worker", icon: "worker" },
  { type: "cache", label: "Cache", icon: "cache" },
  { type: "service", label: "External API", icon: "client" },
];

let nodeIdCounter = 0;

export function ExplorerPageClient() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [activeScenario, setActiveScenario] = useState<ExplorerScenario | null>(null);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const flowTheme = useFlowTheme();
  const abortRef = useRef(false);

  const simulating = useExplorerStore((s) => s.simulating);
  const failedNodes = useExplorerStore((s) => s.failedNodes);
  const enabledPatterns = useExplorerStore((s) => s.enabledPatterns);
  const speed = useExplorerStore((s) => s.speed);
  const setSimulating = useExplorerStore((s) => s.setSimulating);
  const resetVisuals = useExplorerStore((s) => s.resetVisuals);
  const addLog = useExplorerStore((s) => s.addLog);
  const clearLogs = useExplorerStore((s) => s.clearLogs);
  const setNodeState = useExplorerStore((s) => s.setNodeState);
  const setEdgeActive = useExplorerStore((s) => s.setEdgeActive);
  const setInsights = useExplorerStore((s) => s.setInsights);
  const saveArchitecture = useExplorerStore((s) => s.saveArchitecture);
  const savedArchitectures = useExplorerStore((s) => s.savedArchitectures);
  const clearFailures = useExplorerStore((s) => s.clearFailures);
  const toggleFailedNode = useExplorerStore((s) => s.toggleFailedNode);
  const togglePattern = useExplorerStore((s) => s.togglePattern);

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge(
          { ...connection, type: "animated", animated: true, style: { stroke: flowTheme.edgeStroke } },
          eds
        )
      ),
    [setEdges, flowTheme.edgeStroke]
  );

  const addComponent = (comp: typeof componentPalette[0]) => {
    const id = `node-${++nodeIdCounter}`;
    setNodes((nds) => [
      ...nds,
      {
        id,
        type: comp.type,
        position: { x: 80 + Math.random() * 420, y: 60 + Math.random() * 320 },
        data: { label: comp.label, icon: comp.icon },
      },
    ]);
  };

  const applyScenarioSetup = (scenario: ExplorerScenario, templateNodes: Node[]) => {
    clearFailures();
    for (const label of scenario.failLabels ?? []) {
      const match = templateNodes.find((n) =>
        String((n.data as { label?: string }).label ?? "").toLowerCase().includes(label)
      );
      if (match && !useExplorerStore.getState().failedNodes.has(match.id)) {
        toggleFailedNode(match.id);
      }
    }
    for (const pattern of scenario.enablePatterns ?? []) {
      if (!useExplorerStore.getState().enabledPatterns.has(pattern)) togglePattern(pattern);
    }
  };

  const loadTemplate = (templateId: string, scenarioId?: string) => {
    const template = explorerTemplates.find((t) => t.id === templateId);
    if (!template) return;
    nodeIdCounter = template.nodes.length + 10;
    clearLogs();
    resetVisuals(template.nodes.map((n) => n.id));
    clearFailures();
    setNodes(template.nodes.map((n) => ({ ...n })));
    setEdges(
      template.edges.map((e) => ({
        ...e,
        type: "animated",
        animated: true,
        style: { stroke: flowTheme.edgeStroke },
      }))
    );
    setActiveTemplateId(templateId);

    const scenario = scenarioId
      ? explorerScenarios.find((s) => s.id === scenarioId)
      : template.suggestedScenarioId
        ? explorerScenarios.find((s) => s.id === template.suggestedScenarioId)
        : null;

    if (scenario) {
      applyScenarioSetup(scenario, template.nodes);
      setActiveScenario(scenario);
      addLog({ message: `Challenge loaded: ${scenario.title}`, severity: "info" });
    } else {
      setActiveScenario(null);
    }

    addLog({ message: `Loaded template: ${template.title}`, severity: "info" });
    addLog({ message: template.tip, severity: "info" });
  };

  const startScenario = (scenarioId: string) => {
    const scenario = explorerScenarios.find((s) => s.id === scenarioId);
    if (!scenario) return;
    if (activeTemplateId !== scenario.templateId) {
      loadTemplate(scenario.templateId, scenarioId);
      return;
    }
    applyScenarioSetup(scenario, nodes);
    setActiveScenario(scenario);
    addLog({ message: `Challenge started: ${scenario.title}`, severity: "info" });
  };

  const runSimulation = async () => {
    if (nodes.length === 0) return;
    abortRef.current = false;
    setSimulating(true);
    clearLogs();
    resetVisuals(nodes.map((n) => n.id));
    setInsights([]);

    const insights = await simulateArchitecture(
      nodes,
      edges,
      failedNodes,
      enabledPatterns,
      {
        speed,
        onLog: addLog,
        onNodeState: setNodeState,
        onEdgeActive: setEdgeActive,
      }
    );

    if (!abortRef.current) setInsights(insights);
    setSimulating(false);
  };

  const stopSimulation = () => {
    abortRef.current = true;
    setSimulating(false);
  };

  const clearCanvas = () => {
    setNodes([]);
    setEdges([]);
    clearLogs();
    resetVisuals([]);
    useExplorerStore.getState().clearFailures();
  };

  const handleSave = (name: string) => {
    saveArchitecture(name, nodes, edges);
    addLog({ message: `Saved architecture: ${name}`, severity: "success" });
  };

  const handleLoadSaved = (name: string) => {
    const saved = savedArchitectures.find((s) => s.name === name);
    if (!saved) return;
    nodeIdCounter = saved.nodes.length + 10;
    setNodes(saved.nodes);
    setEdges(saved.edges);
    resetVisuals(saved.nodes.map((n) => n.id));
    setActiveScenario(null);
    setActiveTemplateId(null);
    addLog({ message: `Loaded: ${name}`, severity: "info" });
  };

  const handleImport = (imported: { nodes: Node[]; edges: Edge[] }) => {
    nodeIdCounter = imported.nodes.length + 10;
    setNodes(imported.nodes);
    setEdges(imported.edges);
    resetVisuals(imported.nodes.map((n) => n.id));
    setActiveScenario(null);
    setActiveTemplateId(null);
    addLog({ message: "Imported architecture from JSON", severity: "success" });
  };

  const handleExport = () => {
    const payload = JSON.stringify({ nodes, edges }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "architecture.json";
    a.click();
    URL.revokeObjectURL(url);
    addLog({ message: "Exported architecture JSON", severity: "success" });
  };

  return (
    <div className="mx-auto max-w-[1600px] px-6 py-6 h-[calc(100vh-3.5rem)] flex flex-col">
      <div className="mb-4 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Architecture Explorer</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Build systems, inject failures, enable patterns, and watch traffic flow.
          Click a node to select · double-click to kill it.
        </p>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        <ExplorerSidebar
          nodes={nodes}
          activeTemplateId={activeTemplateId}
          onAddComponent={addComponent}
          onLoadTemplate={loadTemplate}
          onStartScenario={startScenario}
          onClear={clearCanvas}
          onSave={handleSave}
          onLoadSaved={handleLoadSaved}
          onExport={handleExport}
          onImport={handleImport}
        />

        <div className="flex-1 flex flex-col gap-3 min-w-0">
          <div className="flex gap-2 shrink-0">
            <Button onClick={runSimulation} disabled={simulating || nodes.length === 0}>
              <Play className="h-4 w-4" />
              {simulating ? "Simulating…" : "Run Simulation"}
            </Button>
            {simulating && (
              <Button variant="outline" onClick={stopSimulation}>
                <Square className="h-4 w-4" /> Stop
              </Button>
            )}
            <Button variant="outline" onClick={() => { clearLogs(); resetVisuals(nodes.map((n) => n.id)); }}>
              <RotateCcw className="h-4 w-4" /> Reset visuals
            </Button>
          </div>

          <ExplorerScenarioBanner
            activeScenario={activeScenario}
            onDismiss={() => setActiveScenario(null)}
          />

          <ExplorerCanvas
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
          />

          <ResizableBottomPanel className="shrink-0">
            <ExplorerLogPanel />
          </ResizableBottomPanel>
        </div>
      </div>
    </div>
  );
}
