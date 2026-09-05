"""
codegraph/__main__.py — stdin/stdout dispatcher for Node.js integration.
Reads {"tool": "codegraph_build", "args": {...}} from stdin, writes result JSON to stdout.
"""

import json
import sys
import asyncio

from .server import _dispatch


def main():
    try:
        payload = json.loads(sys.stdin.read())
        result = asyncio.run(_dispatch(payload["tool"], payload["args"]))
        print(json.dumps(result))
    except Exception as e:
        corrupt = isinstance(e, ValueError) and str(e).startswith("GRAPH_CACHE_CORRUPT")
        print(json.dumps({"error": {
            "code": "GRAPH_CACHE_CORRUPT" if corrupt else "GRAPH_REQUEST_FAILED",
            "message": "Graph cache is corrupt." if corrupt else "Graph request failed.",
            "recovery": "Back up and remove codegraph-cache/graph.json, then rebuild." if corrupt else "Check tool arguments and run ctx doctor."
        }}))
        sys.exit(1)


if __name__ == "__main__":
    main()
