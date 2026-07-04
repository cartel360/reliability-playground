const STORAGE_KEY = "reliability-playground-progress";

export interface LocalProgress {
  completedLabs: string[];
  labAttempts: Record<string, number>;
  lastLabId?: string;
  lastVisitedAt?: string;
}

export function loadProgress(): LocalProgress {
  if (typeof window === "undefined") {
    return { completedLabs: [], labAttempts: {} };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completedLabs: [], labAttempts: {} };
    return JSON.parse(raw) as LocalProgress;
  } catch {
    return { completedLabs: [], labAttempts: {} };
  }
}

export function saveProgress(progress: LocalProgress): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function markLabComplete(labId: string): LocalProgress {
  const progress = loadProgress();
  if (!progress.completedLabs.includes(labId)) {
    progress.completedLabs.push(labId);
  }
  progress.lastLabId = labId;
  progress.lastVisitedAt = new Date().toISOString();
  saveProgress(progress);
  return progress;
}

export function incrementLabAttempt(labId: string): LocalProgress {
  const progress = loadProgress();
  progress.labAttempts[labId] = (progress.labAttempts[labId] ?? 0) + 1;
  progress.lastLabId = labId;
  progress.lastVisitedAt = new Date().toISOString();
  saveProgress(progress);
  return progress;
}

export async function syncProgressToBackend(labId: string, completed: boolean): Promise<void> {
  try {
    await fetch("/api/progress", { method: "GET" });
    if (completed) {
      await fetch("/api/simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ labId }),
      });
    }
  } catch {
    // Backend optional — local progress still works
  }
}
