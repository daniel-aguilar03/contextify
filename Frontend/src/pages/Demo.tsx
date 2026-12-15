import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  FileCode2,
  GitFork,
  Github,
  List,
  Network,
  Lightbulb,
  ChevronRight,
} from "lucide-react";
import { files, links, findings, issueFor, palette } from "@/data/sample";
import { severityLabel } from "@/data/types";
import SampleMap from "@/components/SampleMap";
import "./demo.css";

const source = "https://github.com/daniel-aguilar03/contextify";

export default function Demo() {
  const [selected, setSelected] = useState("payment.ts");
  const [list, setList] = useState(false);
  const [filtered, setFiltered] = useState(false);
  const issue = issueFor(selected);
  const index = findings.findIndex((item) => item.file === selected);
  const related = links.flatMap(([a, b]) =>
    files[a][0] === selected ? [files[b][0]] : files[b][0] === selected ? [files[a][0]] : [],
  );
  function choose(name: string) {
    setSelected(name);
    if (!issueFor(name)) setFiltered(false);
  }
  return (
    <div className="cx">
      <header>
        <div className="wrap">
          <strong>
            <img src={import.meta.env.BASE_URL + "mark.svg"} width="32" height="32" alt="" />
            Contextify
          </strong>
          <nav>
            {import.meta.env.MODE !== "demo" && (
              <a href="/import">
                Open repository <ArrowRight size={15} />
              </a>
            )}
            <a href={source}>
              <Github size={16} /> GitHub <ArrowUpRight size={14} />
            </a>
          </nav>
        </div>
      </header>
      <main className="wrap">
        <div className="heading">
          <div>
            <span className="eyebrow">
              <GitFork size={15} /> Sample review
            </span>
            <h1>
              atlas<span> / </span>checkout
            </h1>
            <p>Follow the connections between files to see where a change could matter.</p>
          </div>
          <div className="metrics">
            {[
              [files.length, "Files"],
              [findings.length, "Findings"],
              [findings.filter((f) => f.severity === "red").length, "High risk"],
            ].map(([n, label]) => (
              <div key={label}>
                <b>{n}</b>
                {label}
              </div>
            ))}
          </div>
        </div>
        <section className="desk">
          <div className="left">
            <div className="tools">
              <button aria-pressed={!list} onClick={() => setList(false)}>
                <Network size={16} /> File map
              </button>
              <button aria-pressed={list} onClick={() => setList(true)}>
                <List size={16} /> Findings
              </button>
              {!list && (
                <label>
                  <input
                    type="checkbox"
                    checked={filtered}
                    onChange={(e) => {
                      setFiltered(e.target.checked);
                      if (e.target.checked && !issue) choose(findings[0].file);
                    }}
                  />{" "}
                  Highlight issues
                </label>
              )}
            </div>
            {list ? (
              <div className="issue-list">
                {findings.map((f) => (
                  <button key={f.id} aria-pressed={selected === f.file} onClick={() => choose(f.file)}>
                    <i style={{ background: palette[f.severity] }} />
                    <span>
                      {f.title}
                      <small>
                        {f.file} · Line {f.line}
                      </small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="drawing">
                <SampleMap selected={selected} choose={choose} filtered={filtered} />
              </div>
            )}
            <div className="legend">
              {(["red", "orange", "yellow", "green"] as const).map((color) => (
                <span key={color}>
                  <i style={{ background: palette[color] }} />
                  {severityLabel[color]}
                </span>
              ))}
            </div>
          </div>
          <aside aria-live="polite">
            <div className="path">
              <FileCode2 size={17} />
              src / {selected}
            </div>
            <div className="review" key={selected}>
              {issue ? (
                <>
                  <div className="level">
                    <span style={{ color: palette[issue.severity] }}>
                      {severityLabel[issue.severity]}
                    </span>
                    Line {issue.line}
                  </div>
                  <h2>{issue.title}</h2>
                  <p>{issue.description}</p>
                  <pre>
                    <code>{issue.codeSnippet}</code>
                  </pre>
                  <h3>
                    <Lightbulb size={15} /> Suggested fix
                  </h3>
                  <p>{issue.rule}</p>
                </>
              ) : (
                <>
                  <h3>
                    <CheckCircle2 size={16} />
                    No sample findings
                  </h3>
                  <h2>{selected}</h2>
                  <p>{files.find((f) => f[0] === selected)?.[3]}</p>
                </>
              )}
              <div className="related">
                <h3>Connected files</h3>
                {related.map((name) => (
                  <button key={name} onClick={() => choose(name)}>
                    {name}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="next"
              onClick={() => choose(findings[(index + 1) % findings.length].file)}
            >
              Next finding <ArrowRight size={16} />
            </button>
          </aside>
        </section>
        <footer>
          <span>Illustrative data · No live AI calls</span>
          <a href={source + "#run-locally"}>
            Run locally <ArrowUpRight size={14} />
          </a>
        </footer>
      </main>
    </div>
  );
}
