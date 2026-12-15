"""Validate a review before reporting a batch as successful."""
import ast
import json
import re


def parse_findings(response, files):
    if isinstance(response, str):
        wrapped = re.search(r"=== FINAL_RESULT ===(.*?)=== END_RESULT ===|\x60\x60\x60(?:json)?(.*?)\x60\x60\x60", response, re.S)
        if wrapped:
            response = (wrapped[1] or wrapped[2] or "").strip()
        try:
            response = json.loads(response)
        except json.JSONDecodeError:
            response = ast.literal_eval(response)
    if not isinstance(response, list):
        raise ValueError("Expected a list of review findings")

    paths = {path.replace("\\", "/") for path in files}
    findings = []
    for entry in response:
        if not isinstance(entry, dict):
            raise ValueError("Expected a review object")
        path = str(entry.get("file", "")).replace("\\", "/")
        level = str(entry.get("severity", "")).lower()
        if path not in paths or level not in {"critical", "high", "medium", "low", "none"}:
            raise ValueError("Invalid file or severity in review")
        if level != "none":
            if not isinstance(entry.get("description"), str):
                raise ValueError("Missing finding description")
            findings.append({**entry, "file": path, "severity": level})
    return findings
