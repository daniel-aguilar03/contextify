import type { Issue } from "@/data/review";
/**
 * API Service for Contextify Backend
 *
 * Handles communication with the Python FastAPI backend for
 * repository analysis and graph data retrieval.
 */

export const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

// Types matching the backend response format
export interface AnalyzeResponse {
  repo_name: string;
  status: string;
  graph_analysis: { node_count: number; edge_count: number };
  rlm_analysis?: { error?: string; issues_found?: number } | null;
  message?: string;
}

export interface GraphNode {
  id: string;
  path: string;
  folder: string;
  severity: "green" | "yellow" | "orange" | "red" | "purple" | "gray";
  issues: number;
  topIssue?: string;
  size?: number;
}

export interface GraphEdge {
  from: string;
  to: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface RepoInfo {
  name: string;
}

/**
 * Analyze a GitHub repository with full RLM scanning
 * @param url GitHub repository URL
 * @param force Force re-download and re-analysis
 * @param runRlm Whether to run RLM analysis (default: false)
 */
export async function analyzeRepo(
  url: string,
  force: boolean = false,
  runRlm: boolean = false,
): Promise<AnalyzeResponse> {
  const response = await fetch(`${API_BASE}/analyze-full`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, force, run_rlm: runRlm }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `Analysis failed: ${response.status}`);
  }

  return response.json();
}

/**
 * Get graph visualization data for a repository
 * @param repoName Name of the analyzed repository
 * @param filesOnly If true, only return file nodes (better for large repos)
 */
export async function getGraph(repoName: string, filesOnly: boolean = true): Promise<GraphData> {
  const params = new URLSearchParams();
  if (filesOnly) params.append("files_only", "true");

  const response = await fetch(`${API_BASE}/graph/${encodeURIComponent(repoName)}/vis?${params}`);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `Failed to get graph: ${response.status}`);
  }

  return response.json();
}

/**
 * List all analyzed repositories
 */
export async function listRepos(): Promise<string[]> {
  const response = await fetch(`${API_BASE}/repos`);

  if (!response.ok) {
    throw new Error(`Failed to list repos: ${response.status}`);
  }

  const data = await response.json();
  return data.repos || [];
}

/**
 * Check if backend is available
 */
export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/`);
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Generate AI insights for a specific file
 * @param repoName Name of the repository
 * @param filePath Path to the file
 * @param issueDescription Optional specific issue description to focus insights on
 */
export async function generateFileInsights(
  repoName: string,
  filePath: string,
  issueDescription?: string,
): Promise<{ insights: string; issues_count: number }> {
  const response = await fetch(`${API_BASE}/rlm/insights`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      repo_name: repoName,
      file_path: filePath,
      issue_description: issueDescription,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `Failed to generate insights: ${response.status}`);
  }

  return response.json();
}

/**
 * Delete analysis data for a repository
 */
export async function deleteRepo(repoName: string): Promise<void> {
  const response = await fetch(`${API_BASE}/graph/${encodeURIComponent(repoName)}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `Failed to delete: ${response.status}`);
  }
}

/**
 * Analyze a local repository with full RLM scanning
 * @param repoName Name of the local repository in repos/ folder
 * @param force Force re-analysis
 * @param runRlm Whether to run RLM analysis (default: false)
 */
export async function analyzeLocalRepo(
  repoName: string,
  force: boolean = false,
  runRlm: boolean = false,
): Promise<AnalyzeResponse> {
  const response = await fetch(`${API_BASE}/analyze-local`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ repo_name: repoName, force, run_rlm: runRlm }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `Analysis failed: ${response.status}`);
  }

  return response.json();
}

// ---------------------------
// RLM issue helpers
// ---------------------------

export type BackendIssue = {
  file?: string;
  severity?: string;
  description?: string;
  line?: number | string;
  line_number?: number;
  category?: string;
  rule?: string;
  type?: string;
  title?: string;
  code?: string;
  snippet?: string;
};

export type Results = { issues_by_file: Record<string, BackendIssue[]> };

const colors: Record<string, Issue["severity"]> = {
  critical: "purple",
  high: "red",
  medium: "orange",
  low: "yellow",
};

export function mapIssues(results: Results): Issue[] {
  return Object.entries(results.issues_by_file).flatMap(([path, entries]) => {
    const file = path.replace(/\\/g, "/");
    return entries.flatMap((entry, index): Issue[] => {
      const level = entry.severity?.toLowerCase();
      if (level === "none") return [];
      const type = entry.type || entry.category;
      return [
        {
          id: file + "#" + index,
          file,
          severity: colors[level] || "gray",
          line: String(entry.line ?? entry.line_number ?? "–"),
          type:
            type === "security" || type === "performance" || type === "style" || type === "syntax"
              ? type
              : "other",
          rule: entry.rule || entry.code || "N/A",
          title: entry.title || entry.description || "Review finding",
          status: "open",
          description: entry.description,
          codeSnippet: entry.snippet,
        },
      ];
    });
  });
}

export async function getRlmResults(repo: string): Promise<Results> {
  const res = await fetch(API_BASE + "/rlm/results/" + encodeURIComponent(repo));
  if (!res.ok) throw new Error("Could not load the review for " + repo);
  return res.json();
}
