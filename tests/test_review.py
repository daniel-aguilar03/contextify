import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from src.api import server
from src.github_fetch import GitHubFetchError, parse_github_url
from src.review_format import parse_findings


class ReviewTests(unittest.TestCase):
    def test_url(self):
        self.assertEqual(parse_github_url("https://github.com/example/atlas.git/"), ("example", "atlas"))
        for url in ["https://example.org/foo/bar", "owner/..", "foo/bar/tree/main", "x"]:
            with self.assertRaises(GitHubFetchError):
                parse_github_url(url)

    def test_markers_and_windows_paths(self):
        items = [{"file": "src\\app.py", "severity": "High", "description": "Empty list"},
                 {"file": "util.py", "severity": "none"}]
        result = parse_findings("```json\n" + json.dumps(items) + "\n```", ["src/app.py", "util.py"])
        self.assertEqual(result, [{"file": "src/app.py", "severity": "high", "description": "Empty list"}])

    def test_invalid_batch_is_not_a_clean_scan(self):
        for response in ["invalid", "{}", [{"file": "missing", "severity": "none"}]]:
            with self.assertRaises((ValueError, SyntaxError)):
                parse_findings(response, ["app.py"])

    def test_build_local_graph_without_provider(self):
        with tempfile.TemporaryDirectory() as tmp:
            prev = os.getcwd()
            os.chdir(tmp)
            try:
                pipeline = server.ContextifyPipeline()
                repo = Path("repos/tiny")
                repo.mkdir()
                (repo / "app.py").write_text("from util import add\nvalue = add(1, 2)\n")
                (repo / "util.py").write_text("def add(a, b):\n    return a + b\n")
                with patch.object(server, "pipeline", pipeline), TestClient(server.app) as client:
                    self.assertEqual(client.post("/analyze-local", json={"repo_name": "absent"}).status_code, 404)
                    res = client.post("/analyze-local", json={"repo_name": "tiny"})
                    self.assertEqual(res.status_code, 200, res.text)
                    self.assertIsNone(res.json()["rlm_analysis"])
                    self.assertIn("stream_end", client.get("/rlm/stream/tiny").text)
                    url = "/graph/tiny/vis?files_only=true"
                    self.assertEqual({n["path"] for n in client.get(url).json()["nodes"]}, {"app.py", "util.py"})
                    report = Path("analysis/tiny/detailed_analysis.json")
                    report.parent.mkdir(parents=True)
                    report.write_text(json.dumps({"issues_by_file": {
                        "app.py": [{"severity": "none"}, {"severity": "high", "description": "Test"}],
                        "util.py": []}}))
                    nodes = {n["path"]: n for n in client.get(url).json()["nodes"]}
                    self.assertEqual(nodes["app.py"]["severity"], "red")
                    self.assertEqual(nodes["app.py"]["issues"], 1)
                    self.assertEqual(nodes["util.py"]["severity"], "green")
            finally:
                os.chdir(prev)
