# Contextify

**Explore a code review as a map of connected files.** Select a file to see what was flagged, how severe it is and which dependencies to inspect next.

[**Try the interactive demo ↗**](https://daniel-aguilar03.github.io/contextify/) · [Run locally](#run-locally) · [Architecture](docs/architecture.md) · [Daniel’s portfolio](https://daniel-aguilar03.github.io/#work)

[![Contextify highlighting payment.ts between orders.ts and store.ts, with a finding about duplicate charges](docs/map.jpg)](https://daniel-aguilar03.github.io/contextify/)

### Follow a finding

A customer submits an order. The payment succeeds, but the response times out. What happens when checkout retries?

1. Open **payment.ts** in the [sample review](https://daniel-aguilar03.github.io/contextify/). The highlighted lines connect the charge to the order and the data store.
2. Select **orders.ts** to see which other files depend on the same flow.
3. Switch to **Findings** and choose **An empty cart breaks checkout**. The side panel shows the line, the failure case and a suggested change.

The hosted demo uses 11 hand-authored files and five illustrative findings. It runs entirely in your browser. The local app builds a graph from a public GitHub repository and supports an optional AI review.

<details>
<summary>View the findings list</summary>

![Findings view with an empty cart example, a code snippet and a proposed fix](docs/findings.jpg)

</details>

## My contribution

I’m [Daniel Aguilar Polanco](https://github.com/daniel-aguilar03). Our team built and pitched [the original prototype](https://github.com/sazbula/Contextify-) as finalists at IE University’s Tech Venture Bootcamp.

- [Graph interaction](https://github.com/sazbula/Contextify-/commit/9279da3d5f94e9da76c1f1115388b145aafb37ec) — I added drag navigation so reviewers could move across a large graph.
- [Review integration](https://github.com/sazbula/Contextify-/commit/b08fe6fdf8997c9c22cc0e97b62e8a48c9ad6889) — I connected the React dashboard to the review API, matched findings to file paths and mapped severity to node colours.

This personal fork keeps the team's commit history. It adds the interactive walkthrough, separates sample and real results, and includes automated checks for imports, graph generation and finding display.

## Run locally

Use **Node.js 22** with npm and **Python 3.12**. Run the browser sample first with just Node.

```sh
git clone https://github.com/daniel-aguilar03/contextify.git
cd contextify/Frontend
npm ci
npm run dev
```

Open [127.0.0.1:8080](http://127.0.0.1:8080). The sample works without a server key. For a real graph, open another terminal at the repository root and start FastAPI.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn src.api.server:app --host 127.0.0.1 --port 8000
```

On Windows PowerShell, use `py -3.12 -m venv .venv` and `.\.venv\Scripts\Activate.ps1` for the first two lines.

Select **Open repository**, paste a small public GitHub repository URL and choose **Build graph**. Grey nodes mean the file has no review. The local graph supports dragging, zooming, folder collapse and file search. Read the [API guide](docs/architecture.md#local-api) for the request format and cache behaviour.

### Optional AI review

In the active Python environment, install `python -m pip install -r requirements-ai.txt`. Copy `.env_template` to `.env` at the repository root and set `OPENAI_API_KEY`. Restart FastAPI, refresh the import page and select **Include AI review**.

Only review trusted projects you have permission to share. This mode sends source content to OpenAI, may incur charges and uses a local model-driven execution environment. Run it in an isolated workspace. Keep keys out of the frontend. Review findings manually before changing code.

## Checks

Run these commands from the repository root with the virtual environment active.

```sh
python -m pip install -r requirements-dev.txt
python -m unittest discover -s tests
python analyze_demo.py
cd Frontend
npm run typecheck
npm run lint
npm test
npm run build
npm run build:demo
```

The [GitHub Actions workflow](https://github.com/daniel-aguilar03/contextify/actions/workflows/checks.yml) tests the API and UI, builds both versions and deploys the sample from `main`. The tests run without paid model calls.
