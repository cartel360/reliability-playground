import type { LabPlugin } from "@/types/lab";
import { idempotencyLab } from "./idempotency";
import { raceConditionsLab } from "./race-conditions";
import { transactionsLab } from "./transactions";
import { isolationLevelsLab } from "./isolation-levels";
import { distributedLocksLab } from "./distributed-locks";
import { outboxPatternLab } from "./outbox-pattern";
import { sagaPatternLab } from "./saga-pattern";
import { cqrsLab } from "./cqrs";
import { eventDrivenLab } from "./event-driven";

const labs: LabPlugin[] = [
  idempotencyLab,
  raceConditionsLab,
  transactionsLab,
  isolationLevelsLab,
  distributedLocksLab,
  outboxPatternLab,
  sagaPatternLab,
  cqrsLab,
  eventDrivenLab,
];

const bySlug = new Map(labs.map((l) => [l.slug, l]));
const byId = new Map(labs.map((l) => [l.id, l]));

export function getLabPlugin(slug: string): LabPlugin | undefined {
  return bySlug.get(slug);
}

export function getAllLabPlugins(): LabPlugin[] {
  return labs;
}

export function getLabPluginById(id: string): LabPlugin | undefined {
  return byId.get(id);
}

export function registerLab(plugin: LabPlugin): void {
  labs.push(plugin);
  bySlug.set(plugin.slug, plugin);
  byId.set(plugin.id, plugin);
}
