const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5288";

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export interface LabDto {
  id: string;
  title: string;
  slug: string;
  category: string;
  order: number;
  description: string;
  problemStatement: string;
  patternName: string;
  patternDescription: string;
  availableFailures: string[];
  availablePatterns: string[];
  blogUrl: string;
  isAvailable: boolean;
  completed: boolean;
}

export interface RoadmapCategoryDto {
  name: string;
  slug: string;
  labs: { id: string; title: string; slug: string; completed: boolean; isAvailable: boolean }[];
}

export interface ProgressDto {
  totalLabs: number;
  completedLabs: number;
  totalAttempts: number;
  completionPercentage: number;
  recentSimulations: { labId: string; labTitle: string; status: string; timestamp: string }[];
  recommendedNextLabId: string | null;
}

export interface ChallengeDto {
  id: string;
  title: string;
  scenario: string;
  choices: string[];
  correctChoice: string;
  explanation: string;
  labId: string;
}

export const api = {
  getLabs: () => fetchApi<LabDto[]>("/api/labs"),
  getLab: (slug: string) => fetchApi<LabDto>(`/api/labs/${slug}`),
  getRoadmap: () => fetchApi<RoadmapCategoryDto[]>("/api/roadmap"),
  getProgress: () => fetchApi<ProgressDto>("/api/progress"),
  getChallenges: () => fetchApi<ChallengeDto[]>("/api/challenges"),
  startSimulation: (labId: string) =>
    fetchApi<{ id: string }>("/api/simulations", {
      method: "POST",
      body: JSON.stringify({ labId }),
    }),
};

export { API_BASE };
