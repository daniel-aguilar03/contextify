"""Build a small graph offline, without changing any saved imports."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from src.api.graph_api import load_graph
from src.graph_builder import GraphBuilder


def main():
    with TemporaryDirectory() as tmp:
        folder = Path(tmp) / "checkout"
        folder.mkdir()
        (folder / "cart.py").write_text("from pricing import total\namount = total([9, 12])\n")
        (folder / "pricing.py").write_text("def total(cents):\n    return sum(cents)\n")
        builder = GraphBuilder(folder)
        builder.build()
        output = Path(tmp) / "example_checkout"
        builder.save(output)
        graph = load_graph(output).to_vis_format(files_only=True)
        print(json.dumps(graph, indent=2))


if __name__ == "__main__":
    main()
