import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { mapIssues } from "@/services/api";
import Demo from "@/pages/Demo";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("file review", () => {
  it("normalizes paths and gives each file an independent insight key", () => {
    const issues = mapIssues({
      issues_by_file: {
        "lib\\x.ts": [{ severity: "high", line_number: 12 }],
        "other/x.ts": [{ severity: "low" }],
      },
    });
    expect(issues[0]).toMatchObject({ file: "lib/x.ts", severity: "red", line: "12" });
    expect(issues[0].id).not.toBe(issues[1].id);
  });
  it("never substitutes sample data for a clean result", () => {
    expect(mapIssues({ issues_by_file: { "x.ts": [{ severity: "none" }] } })).toEqual([]);
    expect(mapIssues({ issues_by_file: {} })).toEqual([]);
  });
  it("switches files and views without a server", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<Demo />);
    fireEvent.click(screen.getByRole("button", { name: "app.ts" }));
    expect(screen.getByText("No sample findings")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Highlight issues"));
    expect(screen.getByText("A retry can charge twice")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next finding" }));
    expect(screen.getByText("Two orders can claim the last item")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Findings" }));
    fireEvent.click(screen.getByRole("button", { name: /An empty cart/ }));
    expect(screen.getByText("Line 14")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
});
