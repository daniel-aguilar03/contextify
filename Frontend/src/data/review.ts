import { Severity } from "./types";

export interface FileNode {
  id: string;
  path: string;
  folder: string;
  x: number;
  y: number;
  severity: Severity;
  issues: number;
  topIssue?: string;
  size?: number;
}

export interface Edge {
  from: string;
  to: string;
}

export interface Issue {
  id: string;
  file: string;
  line: string;
  severity: Severity;
  type: "syntax" | "security" | "performance" | "style" | "other";
  title: string;
  rule: string;
  status: "open" | "resolved" | "ignored";
  description?: string;
  codeSnippet?: string;
}
