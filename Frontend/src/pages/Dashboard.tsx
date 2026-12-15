import { useState, useEffect } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import FileGraph from "@/components/dashboard/FileGraph";
import FileDetailsDrawer from "@/components/dashboard/FileDetailsDrawer";
import type { FileNode, Edge, Issue } from "@/data/review";
import AppHeader from "@/components/layout/AppHeader";
import { getGraph, getRlmResults, mapIssues } from "@/services/api";
import { Loader2 } from "lucide-react";

const Dashboard = () => {
  const [selectedNode, setSelectedNode] = useState<FileNode | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [showFlagged, setShowFlagged] = useState(false);
  const [showHighSeverity, setShowHighSeverity] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Graph data state
  const [nodes, setNodes] = useState<FileNode[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const ai = localStorage.getItem("reviewMode") === "ai";
  const repoName = localStorage.getItem("currentRepo");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        if (!repoName) throw new Error("Open a repository first.");
        const graph = await getGraph(repoName);
        const review = ai ? mapIssues(await getRlmResults(repoName)) : [];
        if (cancelled) return;
        setNodes(
          graph.nodes.map((node) => ({
            ...node,
            x: 0,
            y: 0,
            ...(!ai ? { severity: "gray" as const, issues: 0, topIssue: undefined } : {}),
          })),
        );
        setEdges(graph.edges);
        setIssues(review);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load review");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [ai, repoName]);

  const filteredNodes = nodes.filter(
    (node) =>
      (!showFlagged || node.issues > 0) &&
      (!showHighSeverity || ["red", "purple"].includes(node.severity)) &&
      node.path.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );
  const fileIssues = issues.filter((issue) => issue.file === selectedNode?.path);
  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <AppHeader backTo="/import" backAriaLabel="Back to import" />
      {!ai && <p className="px-5 py-2 text-sm text-muted-foreground">Graph only · AI review is off</p>}
      <div className="flex flex-1 overflow-hidden">
        <DashboardSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          showFlagged={showFlagged}
          onShowFlaggedChange={setShowFlagged}
          showHighSeverity={showHighSeverity}
          onShowHighSeverityChange={setShowHighSeverity}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <div className="flex-1 relative overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-sm">Loading graph...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <p className="text-sm">{error}</p>
                <p className="text-xs mt-1">Use the back arrow to try another repository.</p>
              </div>
            </div>
          ) : (
            activeTab === "overview" && (
              <FileGraph
                nodes={filteredNodes}
                edges={edges}
                onNodeClick={setSelectedNode}
                selectedNodeId={selectedNode?.id}
              />
            )
          )}
        </div>

        <FileDetailsDrawer
          node={selectedNode}
          issues={fileIssues}
          onClose={() => setSelectedNode(null)}
        />
      </div>
    </div>
  );
};

export default Dashboard;
