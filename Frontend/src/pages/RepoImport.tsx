import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GitBranch, Loader2 } from "lucide-react";
import { analyzeRepo, API_BASE } from "@/services/api";

export default function RepoImport() {
  const navigate = useNavigate();
  const [url, setUrl] = useState("");
  const [ready, setReady] = useState(false);
  const [ai, setAi] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const stream = useRef<EventSource>();
  useEffect(() => {
    const controller = new AbortController();
    fetch(API_BASE + "/rlm/status", { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setReady(data.available === true))
      .catch(() => setReady(false));
    return () => {
      controller.abort();
      stream.current?.close();
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (status) return;
    const repo = url
      .trim()
      .replace(/\/$/, "")
      .replace(/\.git$/, "");
    if (!/^(https?:\/\/(www\.)?)?github\.com\/[\w-]+\/[\w.-]+$/i.test(repo)) {
      setError("Use a public repository URL such as https://github.com/owner/project");
      return;
    }
    setError("");
    setStatus("Building the file graph…");
    const name = repo.split("/").pop();
    try {
      if (ai) {
        stream.current = new EventSource(API_BASE + "/rlm/stream/" + encodeURIComponent(name));
        stream.current.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "batch_start")
            setStatus("Reviewing batch " + data.batch + " of " + data.total_batches);
        };
      }
      const result = await analyzeRepo(repo, false, ai);
      if (ai && result.rlm_analysis?.error) throw new Error(result.rlm_analysis.error);
      localStorage.setItem("currentRepo", result.repo_name);
      localStorage.setItem("reviewMode", ai ? "ai" : "graph");
      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Start the local FastAPI server and check VITE_API_URL."
          : err instanceof Error
            ? err.message
            : "Import failed",
      );
      setStatus("");
    } finally {
      stream.current?.close();
    }
  }

  return (
    <main className="min-h-screen grid place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-lg space-y-5">
        <Link to="/" className="text-muted-foreground">
          ← Sample review
        </Link>
        <GitBranch className="text-violet-400" size={32} />
        <h1 className="text-3xl font-bold">Map a public repository</h1>
        <p className="text-muted-foreground">
          The local server downloads the source and reuses it on later visits. Use a small project you
          trust.
        </p>
        <input
          aria-label="Public GitHub URL"
          placeholder="https://github.com/owner/project"
          required
          className="bg-card border rounded-lg w-full p-4"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <label className="flex gap-3 items-center">
          <input
            type="checkbox"
            disabled={!ready || !!status}
            checked={ai}
            onChange={(e) => setAi(e.target.checked)}
          />
          Include AI review
        </label>
        <p className="text-sm text-muted-foreground">
          {ready
            ? "AI review sends file contents to OpenAI and may incur charges."
            : "Graph mode needs no key. AI review requires the optional backend setup."}
        </p>
        <button
          className="rounded-lg bg-primary flex items-center justify-center gap-2 w-full py-3 font-medium"
          disabled={!!status}
        >
          {status && <Loader2 className="animate-spin" size={16} />}
          {status || (ai ? "Map and review" : "Build graph")}
        </button>
        {error && (
          <p role="alert" className="text-red-400">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
