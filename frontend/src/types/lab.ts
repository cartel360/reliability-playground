import type { Node, Edge } from "@xyflow/react";

export type LabCategory =
  | "Foundations"
  | "Reliability"
  | "DistributedSystems"
  | "Messaging"
  | "Scaling";

export type SimulationStatus = "idle" | "running" | "paused" | "completed" | "failed";

export type EventSeverity = "info" | "success" | "warning" | "error";

export type GuidedStepAction =
  | "read"
  | "run"
  | "enable-pattern"
  | "reset"
  | "quiz"
  | "compare"
  | "custom";

export interface SimulationEvent {
  id: string;
  type: string;
  message: string;
  sourceNode?: string;
  targetNode?: string;
  severity: EventSeverity;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface TimelineEntry {
  id: string;
  label: string;
  timestamp: Date;
  status: "pending" | "active" | "completed" | "failed";
}

export interface MetricPoint {
  time: number;
  value: number;
  label?: string;
}

export interface ActivePacket {
  id: string;
  sourceNode: string;
  targetNode: string;
  edgeId?: string;
  label?: string;
  severity?: EventSeverity;
  reverse?: boolean;
}

export interface ComparisonMetric {
  label: string;
  before: string | number;
  after?: string | number;
  success?: boolean;
}

export interface ComparisonSnapshot {
  id: string;
  label: string;
  patternEnabled: boolean;
  timestamp: Date;
  metrics: ComparisonMetric[];
  success: boolean;
}

export interface LabQuiz {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LabGuidedStep {
  id: string;
  title: string;
  instruction: string;
  action: GuidedStepAction;
  quizId?: string;
  /** Returns true when this step can be marked complete */
  isComplete?: (state: LabSimulationState) => boolean;
}

export interface LabParameter {
  id: string;
  label: string;
  type: "number" | "range" | "select";
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  defaultValue: number | string;
  /** Maps to state.custom key */
  customKey: string;
}

export interface ProductionScenario {
  title: string;
  description: string;
  company?: string;
}

export interface LabLearningContent {
  whatHappened: string;
  whyItHappened: string;
  howToFix: string;
  productionExamples: string[];
  productionScenarios?: ProductionScenario[];
  commonMistakes: string[];
  furtherReading: { title: string; url: string }[];
}

export interface LabAction {
  id: string;
  label: string;
  description?: string;
  variant?: "default" | "destructive" | "outline";
  disabled?: (state: LabSimulationState) => boolean;
}

export interface LabSimulationState {
  status: SimulationStatus;
  patternEnabled: boolean;
  activeFailure: string | null;
  speed: number;
  events: SimulationEvent[];
  timeline: TimelineEntry[];
  metrics: Record<string, MetricPoint[]>;
  nodeStates: Record<string, NodeVisualState>;
  custom: Record<string, unknown>;
  activePackets: ActivePacket[];
  comparisonSnapshots: ComparisonSnapshot[];
}

export interface NodeVisualState {
  status: "idle" | "active" | "success" | "error" | "locked" | "processing";
  label?: string;
  badge?: string;
  pulse?: boolean;
}

export type EmitEvent = (event: Omit<SimulationEvent, "id" | "timestamp">) => void;
export type UpdateNode = (nodeId: string, nodeState: Partial<NodeVisualState>) => void;
export type SetCustom = (key: string, value: unknown) => void;

export interface SimulationHelpers {
  emit: EmitEvent;
  updateNode: UpdateNode;
  setCustom: SetCustom;
  getState: () => LabSimulationState;
  emitPacket: (packet: Omit<ActivePacket, "id">) => void;
  clearPackets: () => void;
}

export interface LabPlugin {
  id: string;
  slug: string;
  title: string;
  category: LabCategory;
  description: string;
  problemStatement: string;
  patternName: string;
  patternDescription: string;
  availableFailures: string[];
  availablePatterns: string[];
  blogUrl: string;
  isAvailable: boolean;

  getNodes: () => Node[];
  getEdges: () => Edge[];
  getInitialState: () => LabSimulationState;
  getActions: () => LabAction[];
  primaryActionId?: string;
  getGuidedSteps?: () => LabGuidedStep[];
  getQuizzes?: () => LabQuiz[];
  getParameters?: () => LabParameter[];
  getComparisonMetrics: (state: LabSimulationState) => ComparisonMetric[];
  getLearningContent: (state: LabSimulationState) => LabLearningContent;

  executeAction: (
    actionId: string,
    state: LabSimulationState,
    helpers: SimulationHelpers
  ) => Promise<Partial<LabSimulationState>>;

  injectFailure?: (
    failure: string,
    state: LabSimulationState
  ) => Partial<LabSimulationState>;

  enablePattern?: (
    pattern: string,
    state: LabSimulationState
  ) => Partial<LabSimulationState>;

  /** Whether this failure changes simulation behavior */
  applyFailureDuringRun?: (
    failure: string,
    state: LabSimulationState,
    helpers: SimulationHelpers
  ) => boolean | Promise<boolean>;
}

export interface LabDefinitionMeta {
  id: string;
  slug: string;
  title: string;
  category: LabCategory;
  description: string;
  isAvailable: boolean;
}

export interface ExplorerTemplate {
  id: string;
  title: string;
  description: string;
  nodes: Node[];
  edges: Edge[];
  tip: string;
  suggestedScenarioId?: string;
}
