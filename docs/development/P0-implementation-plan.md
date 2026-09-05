# P0 Productization Implementation Plan

> Execute task by task with test-driven development and independent code review.

**Goal:** Complete R01–R07 from PRD.zh-CN.md and submit verified changes to GitHub.
**Architecture:** Preserve Node MCP/CLI and Python graph components. Add diagnostics, guarded errors, artifact smoke tests, release automation, and user documentation.
**Tech Stack:** Node ESM, node:test, Python 3.11+, pytest, uv, GitHub Actions, npm, GHCR.
**Spec:** [PRD](PRD.zh-CN.md).

## Constraints

- Preserve public tool names and npm entry points; every behavior change needs regression coverage.
- Use actual publisher ownership evidence. Never invent a successful package publication.
- No unrelated P1 work or synthetic commit inflation. Commit independently verifiable changes.
- Develop in the fresh clone on codex/p0-productization; no user checkout is modified.

## Task 1 — Identity and test baseline (R01/R04)

- [ ] Inspect source origins and registry ownership. Update package.json, lockfile, pyproject.toml and plugin links consistently.
- [ ] Remove blanket docs/tests/scripts ignores; preserve generated-data ignores.
- [ ] Correct Python test discovery in pyproject.toml. Run `uv run pytest` and `npm test` with isolated CONTEXT_MCP_DIR.
- [ ] Add source syntax checking for all shipped JS. Verify `npm run check` and commit metadata/baseline separately.

## Task 2 — Environment diagnostics (R03)

Files: src/doctor.js, src/doctor.test.js, src/cli.js.
Interface: CLI `ctx doctor [--json] [--path <project>] [--require-graph]`, structured checks and nonzero exit for required failures.
- [ ] Write tests covering healthy project, absent graph runtime, corrupt graph, invalid directory and redaction; run failing tests.
- [ ] Implement bounded subprocess runtime checks, directory access and graph diagnostics with fixes. Missing optional graph is warning unless explicitly required.
- [ ] Wire CLI without automatic network/update check or config generation; rerun tests and commit.

## Task 3 — Project boundary and failures (R07)

Files: src/guard.js, src/errors.js, src/server.js, src/tools/codegraph.js, src/index.js, src/http.js, Python cache/dispatcher and regression tests.
- [ ] Reproduce nonexistent target through an escaping symlink, bridge timeout/malformed output, corrupt graph and --data-dir startup isolation.
- [ ] Resolve nearest existing ancestor, fail closed on path errors, return stable error codes and recovery guidance; preserve successful MCP payloads.
- [ ] Verify two independent server sessions retain independent roots and HTTP authentication rejects invalid tokens.
- [ ] Run targeted regression tests followed by both complete suites; commit boundary, bridge and startup fixes separately.

## Task 4 — Distribution and CI (R02/R04/R06)

Files: scripts/smoke-package.mjs, scripts/check-source.mjs, .github/workflows/ci.yml, .github/workflows/release.yml, docker/Dockerfile, docker/compose.yaml, .dockerignore.
- [ ] Pack the npm tarball; install into an isolated temporary directory. Launch installed MCP with SDK client, save/get memory without uv, then build/query Python fixture with uv.
- [ ] Build wheel/sdist with uv; verify version agreement and include required package files.
- [ ] Add OS/runtime CI matrix, artifact smoke and container tests. Release job must depend on successful checks and verify tag version.
- [ ] Publish immutable version artifacts with checksums and source SHA; GHCR linked to repository. npm uses actual configured credentials only.
- [ ] Commit and run GitHub CI; fix observed failures before release.

## Task 5 — Documentation and handoff (R05/R06)

Files: bilingual README, docs/{getting-started,architecture,reference,guides,releases}, examples/quickstart, CONTRIBUTING.md, SECURITY.md, CHANGELOG.md and issue/PR templates.
- [ ] Document verified install commands, tools, doctor, architecture, errors, security boundary and compatibility matrix.
- [ ] Remove unmeasured claims; publish only actual test evidence and explicitly distinguish registry availability from local artifacts.
- [ ] Review links and reproduce quickstart, commit docs.
- [ ] Independent whole-branch review; resolve findings, push commits to GitHub and verify remote SHA/CI. Record release URLs or concrete missing external permissions.

## Execution evidence

Updated during implementation; final status is recorded in docs/releases/P0-verification.md.
