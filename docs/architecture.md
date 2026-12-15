# How a review reaches the dashboard

[Back to Contextify](../README.md) · [Interactive sample](https://daniel-aguilar03.github.io/contextify/)

The hosted walkthrough and local importer share the same [finding mapper](../Frontend/src/services/api.ts). Only the local importer calls FastAPI. The walkthrough uses a fixed layout and [sample data](../Frontend/src/data/sample.ts) so a visitor can explore the same example every time.

## Local pipeline

```mermaid
flowchart TD
    UI[React import form] -->|POST /analyze-full| API[FastAPI]
    API --> Fetch[Public GitHub archive]
    Fetch --> Graph[Python AST and pattern matching]
    Graph --> G[NetworkX file graph]
    G -->|Graph only| Map[React file map]
    G -->|Optional review| Review[Source batches and graph context]
    Review --> Model[Recursive language model]
    Model --> Validate[Check file paths and severity]
    Validate --> Store[Results by file]
    Store --> Map
    Store --> List[Filterable findings]
```

| Stage | Implementation | Design choice |
| --- | --- | --- |
| Import | [Fetcher](../src/github_fetch.py) and [pipeline](../src/pipeline.py) | Download the public archive for `main`, falling back to `master`. Reject different owners sharing a cached folder name. |
| Graph | [Graph builder](../src/graph_builder.py) | Parse Python with the AST module. Use patterns for additional languages and estimate file links from imports. |
| Review | [Scanner](../src/rlm_scanner.py) | Send up to ten source files per batch with graph context. Retry failed batches up to three attempts. |
| Validation | [Review format](../src/review_format.py) | Match findings to batch paths. Exclude `none` markers from issue counts and reject invalid results. |
| Display | [Graph API](../src/api/graph_api.py) and [dashboard](../Frontend/src/pages/Dashboard.tsx) | Show the highest severity on each file. Fetch the completed review once and match issues by full relative path. |

Two files can both be named `index.ts`. The UI normalizes path separators and combines the full path with the finding index so each file keeps its own explanation. The findings list and file panel both use the same mapping. A failed request displays an error, and an empty result stays empty.

## Local API

With the backend running, open [the interactive API docs](http://127.0.0.1:8000/docs). For a quick offline check, `python analyze_demo.py` builds a temporary two-file project and prints the edge from `cart.py` to `pricing.py`.

| Request | Purpose |
| --- | --- |
| `GET /` | Check service health. |
| `GET /rlm/status` | Check whether the optional scanner initialized. This does not validate billing or model access. |
| `POST /analyze-full` | Send `{"url":"https://github.com/owner/project","run_rlm":false}` to build a graph. Substitute a public repository you trust. |
| `POST /analyze-local` | Send `{"repo_name":"project","run_rlm":false}` for a project already in `repos/project/`. |
| `GET /graph/{repo_name}/vis?files_only=true` | Retrieve file nodes and edges. |
| `GET /rlm/stream/{repo_name}` | Stream progress events during a review. |
| `GET /rlm/results/{repo_name}` | Retrieve saved findings grouped by file. |
| `POST /rlm/insights` | Request a separate AI explanation for a file or issue. |

## Storage and limits

- Run the server from a fresh checkout. The working directory holds downloaded files in `repos/`, generated graphs in `output/` and optional reviews in `analysis/`. Keep these folders private. Load only locally generated graph files because the cache uses Python pickle.
- Imports reuse cached source. For a fresh snapshot, use a new workspace or request `"force":true` through the API. A forced import replaces the cached source. Use a separate directory for work you edit.
- The local prototype has no account system or job isolation. Keep it on loopback and run one import at a time. The UI defaults to `http://127.0.0.1:8000`. To change it, copy [the frontend template](../Frontend/.env_template) to `Frontend/.env.local`, set `VITE_API_URL` and restart Vite.
- The graph approximates imports. Aliases, generated code and dynamic imports may be missed. Batches cap the file count, but a large file or graph may still exceed model limits.
- A grey node has no review and a green node has no reported findings. Model output can be incomplete or incorrect. The [original team example](../examples/team-review.json) is retained separately from live results.
