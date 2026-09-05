# Contributing

## Development setup

Use Node.js 18+, Python 3.11+, and uv:

```bash
npm ci --omit=optional
uv sync --group dev --extra treesitter
ctx doctor --json --path . --require-graph
```

Create a focused branch, keep generated graph/cache data out of commits, and update user-facing documentation when behavior changes.

## Checks

Run the complete suites before opening a pull request:

```bash
npm run check
npm test
uv run pytest
```

When changing distribution, also build and smoke-test the packed artifacts. Do not claim npm, GitHub Release, or GHCR availability until the artifact is visible and independently installable.

## Pull requests

Explain the problem, resulting behavior, security implications, and verification. Preserve public tool names and CLI entry points unless a breaking change is explicitly planned. New behavior should include regression coverage. Link the relevant issue and update `CHANGELOG.md` for user-visible changes.

By submitting a contribution, you represent that you have the right to submit it under the repository's declared license terms. The upstream provenance caveat in [NOTICE.md](NOTICE.md) remains subject to maintainer review.
