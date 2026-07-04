"use client";

import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useExplorerStore, EXPLORER_PATTERNS, EXPLORER_FAILURES } from "@/stores/explorer-store";
import { explorerTemplates } from "@/lib/explorer-templates";
import { explorerScenarios } from "@/lib/explorer-scenarios";
import {
  Plus, Layers, Shield, AlertTriangle, Save, Trash2, Zap, Target, Download, Upload,
} from "lucide-react";
import type { Node, Edge } from "@xyflow/react";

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

interface ExplorerSidebarProps {
  nodes: Node[];
  activeTemplateId: string | null;
  onAddComponent: (comp: typeof componentPalette[0]) => void;
  onLoadTemplate: (id: string) => void;
  onStartScenario: (scenarioId: string) => void;
  onClear: () => void;
  onSave: (name: string) => void;
  onLoadSaved: (name: string) => void;
  onExport: () => void;
  onImport: (data: { nodes: Node[]; edges: Edge[] }) => void;
}

export function ExplorerSidebar({
  nodes,
  activeTemplateId,
  onAddComponent,
  onLoadTemplate,
  onStartScenario,
  onClear,
  onSave,
  onLoadSaved,
  onExport,
  onImport,
}: ExplorerSidebarProps) {
  const enabledPatterns = useExplorerStore((s) => s.enabledPatterns);
  const failedNodes = useExplorerStore((s) => s.failedNodes);
  const togglePattern = useExplorerStore((s) => s.togglePattern);
  const toggleFailedNode = useExplorerStore((s) => s.toggleFailedNode);
  const clearFailures = useExplorerStore((s) => s.clearFailures);
  const selectedNodeId = useExplorerStore((s) => s.selectedNodeId);
  const speed = useExplorerStore((s) => s.speed);
  const setSpeed = useExplorerStore((s) => s.setSpeed);
  const savedList = useExplorerStore((s) => s.savedArchitectures);
  const [saveName, setSaveName] = useState("My Architecture");
  const importRef = useRef<HTMLInputElement>(null);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const templateScenarios = activeTemplateId
    ? explorerScenarios.filter((s) => s.templateId === activeTemplateId)
    : explorerScenarios;

  const applyQuickFailure = (matchFn: (label: string) => boolean) => {
    const target = nodes.find((n) => matchFn(String((n.data as { label?: string }).label ?? "")));
    if (target && !failedNodes.has(target.id)) toggleFailedNode(target.id);
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as { nodes: Node[]; edges: Edge[] };
        if (parsed.nodes && parsed.edges) onImport(parsed);
      } catch {
        /* ignore invalid JSON */
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="w-60 shrink-0 space-y-3 overflow-auto pb-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Layers className="h-4 w-4" /> Templates
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {explorerTemplates.map((t) => (
            <button
              key={t.id}
              onClick={() => onLoadTemplate(t.id)}
              className="w-full text-left rounded-lg border border-border p-2.5 hover:border-accent/50 hover:bg-card-hover transition-colors"
            >
              <div className="text-sm font-medium">{t.title}</div>
              <CardDescription className="text-xs mt-0.5 line-clamp-2">{t.tip}</CardDescription>
            </button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Target className="h-4 w-4" /> Challenges
          </CardTitle>
          <CardDescription className="text-xs">Guided failure scenarios</CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {templateScenarios.map((s) => (
            <button
              key={s.id}
              onClick={() => onStartScenario(s.id)}
              className="w-full text-left rounded-lg border border-border px-2.5 py-2 text-xs hover:border-accent/50 hover:bg-card-hover transition-colors"
            >
              <div className="font-medium">{s.title}</div>
              <div className="text-muted-foreground mt-0.5">{s.steps.length} steps</div>
            </button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Components</CardTitle>
        </CardHeader>
        <CardContent className="space-y-0.5">
          {componentPalette.map((comp) => (
            <button
              key={comp.label}
              onClick={() => onAddComponent(comp)}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted-foreground hover:bg-card-hover hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" /> {comp.label}
            </button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Shield className="h-4 w-4" /> Patterns
          </CardTitle>
          <CardDescription className="text-xs">Toggle reliability patterns globally</CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {EXPLORER_PATTERNS.map((p) => (
            <button
              key={p.id}
              onClick={() => togglePattern(p.id)}
              className={`w-full text-left rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                enabledPatterns.has(p.id)
                  ? "border-success bg-success/10 text-success"
                  : "border-border hover:border-accent/50"
              }`}
            >
              <div className="font-medium">{p.label}</div>
              <div className="text-muted-foreground mt-0.5 leading-snug">{p.description}</div>
            </button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> Failures
          </CardTitle>
          <CardDescription className="text-xs">
            {selectedNode
              ? `Selected: ${(selectedNode.data as { label: string }).label} — click to toggle down`
              : "Click a node on the canvas to mark it as failed"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {EXPLORER_FAILURES.filter((f) => f.id !== "high-latency").map((f) => (
              <Button
                key={f.id}
                size="sm"
                variant="outline"
                className="text-[10px] h-7 px-2"
                disabled={nodes.length === 0}
                onClick={() => applyQuickFailure(f.match)}
              >
                {f.label}
              </Button>
            ))}
          </div>
          {selectedNode && (
            <Button
              size="sm"
              variant={failedNodes.has(selectedNode.id) ? "destructive" : "outline"}
              className="w-full"
              onClick={() => toggleFailedNode(selectedNode.id)}
            >
              {failedNodes.has(selectedNode.id) ? "Restore node" : "Kill this node"}
            </Button>
          )}
          {failedNodes.size > 0 && (
            <div className="flex flex-wrap gap-1">
              {[...failedNodes].map((id) => {
                const n = nodes.find((nd) => nd.id === id);
                return (
                  <Badge key={id} variant="danger" className="cursor-pointer text-[10px]" onClick={() => toggleFailedNode(id)}>
                    {(n?.data as { label: string })?.label ?? id} ×
                  </Badge>
                );
              })}
            </div>
          )}
          <Button size="sm" variant="ghost" className="w-full text-xs" onClick={clearFailures}>
            Clear all failures
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Zap className="h-4 w-4" /> Speed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <input
            type="range" min={0.5} max={3} step={0.5} value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-full accent-accent"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Save className="h-4 w-4" /> Save / Load
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <input
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs"
            placeholder="Architecture name"
          />
          <Button size="sm" variant="outline" className="w-full" onClick={() => onSave(saveName)}>
            Save
          </Button>
          <div className="flex gap-1">
            <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={onExport} disabled={nodes.length === 0}>
              <Download className="h-3 w-3" /> Export
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs"
              onClick={() => importRef.current?.click()}
            >
              <Upload className="h-3 w-3" /> Import
            </Button>
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportFile(file);
                e.target.value = "";
              }}
            />
          </div>
          {savedList.map((s) => (
            <button
              key={s.name}
              onClick={() => onLoadSaved(s.name)}
              className="w-full text-left text-xs rounded border border-border px-2 py-1.5 hover:bg-card-hover"
            >
              {s.name}
              <span className="text-muted-foreground block">{new Date(s.savedAt).toLocaleDateString()}</span>
            </button>
          ))}
        </CardContent>
      </Card>

      <Button size="sm" variant="ghost" className="w-full text-muted-foreground" onClick={onClear}>
        <Trash2 className="h-3.5 w-3.5" /> Clear canvas
      </Button>
    </div>
  );
}
