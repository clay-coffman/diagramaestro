# Diagramaestro

Diagramaestro, invoked as `dia`, is a local artifact renderer for Codex and
Claude Code projects. It lets agents edit durable structured sources under
`.diagramaestro/artifacts/<slug>` while Dia renders disposable browser output
with Astro, MDX, JSON/YAML, reusable components, and optional Sprotty-backed
visual maps.

The core idea is:

```txt
agents edit:
  manifest.yaml
  sections/*.mdx
  data/*.json
  snippets/*

dia renders:
  .diagramaestro/dist/<slug>/index.html
  .diagramaestro/exports/<slug>.html

dia tracks:
  .diagramaestro/history/<slug>/
```

Generated HTML is output, not source of truth.

## Requirements

- Node.js `>=20.11.0`
- pnpm `>=9`

If pnpm is managed through Corepack:

```sh
corepack enable
```

## Install Locally

From a clone of this repo:

```sh
git clone https://github.com/clay-coffman/diagramaestro.git
cd diagramaestro
pnpm install
pnpm build
pnpm link --global
dia --version
```

The package exposes both `dia` and `diagramaestro`; `dia` is the intended short
command.

When you update Diagramaestro itself, rebuild and relink:

```sh
cd /path/to/diagramaestro
pnpm install
pnpm build
pnpm link --global
```

Then restart any running Codex or Claude Code session so it reloads the latest
CLI behavior and skill text.

## Use In A Project

Go to the project where you want local artifacts:

```sh
cd /path/to/your/project
dia init
```

`dia init` does three things:

- creates `.diagramaestro/`
- updates only `.gitignore`
- installs the Diagramaestro skill into `.agents/skills/diagramaestro` and
  `.claude/skills/diagramaestro`

It does not add instructions to `AGENTS.md` or `CLAUDE.md`.

## Create A Workflow Diagram

Use `dia workflow` when you want to visualize how a system works. This path
creates a diagram-first artifact: the first block is a Sprotty workflow canvas,
and longer explanations live in the inspector instead of visible node text.

Create `/tmp/scraper-pipeline.workflow.json`:

```json
{
  "schemaVersion": 1,
  "title": "Scraper Publication Workflow",
  "question": "How can scraped data reach publication?",
  "lanes": [
    { "id": "trigger", "label": "Trigger", "tone": "input" },
    { "id": "extract", "label": "Extract", "tone": "compute" },
    { "id": "gate", "label": "Gate", "tone": "risk" },
    { "id": "write", "label": "Write", "tone": "storage" }
  ],
  "steps": [
    { "id": "start", "label": "Start refresh", "lane": "trigger", "kind": "start" },
    { "id": "fetch", "label": "Fetch sources", "lane": "extract", "kind": "external" },
    { "id": "validate", "label": "Validate result", "lane": "gate", "kind": "decision", "status": "warning" },
    { "id": "store", "label": "Write rows", "lane": "write", "kind": "write" }
  ],
  "transitions": [
    { "id": "start-fetch", "from": "start", "to": "fetch", "label": "request" },
    { "id": "fetch-validate", "from": "fetch", "to": "validate", "label": "candidate", "kind": "data" },
    { "id": "validate-store", "from": "validate", "to": "store", "label": "approved", "kind": "write", "criticality": "high" }
  ]
}
```

Then run:

```sh
dia workflow scraper-pipeline /tmp/scraper-pipeline.workflow.json
dia validate scraper-pipeline
dia dev --status
dia dev scraper-pipeline --port 4321
```

If a dev server is already running, `dia dev scraper-pipeline --port 4321`
prints the existing URL and exits. The running server hot-reloads changes from
`.diagramaestro/artifacts/scraper-pipeline`.

`dia workflow` creates or updates:

```txt
.diagramaestro/artifacts/scraper-pipeline/
  manifest.yaml
  data/workflow-map.json
```

Keep workflow labels short: lane labels are capped at 18 characters, step
labels at 32, and transition labels at 24. Put longer notes in `summary`,
`detail`, or `sourceRefs`.

## Create An Architecture Decision Artifact

For the fastest first preview, use `dia draft` with a compact JSON or YAML spec.
This avoids asking the agent to hand-author every canonical source file.

Create `/tmp/scraper-pipeline.draft.json`:

```json
{
  "schemaVersion": 1,
  "title": "Scraper Pipeline Architecture",
  "description": "Fast draft of validation and write boundaries.",
  "question": "Where can invalid data reach publication?",
  "recommendation": "Keep deterministic validation before durable writes.",
  "confidence": "medium",
  "lanes": [
    { "id": "input", "label": "Input", "tone": "input" },
    { "id": "compute", "label": "Compute", "tone": "compute" },
    { "id": "validation", "label": "Validation", "tone": "risk" },
    { "id": "storage", "label": "Storage", "tone": "storage" }
  ],
  "nodes": [
    { "id": "request", "label": "Refresh request", "lane": "input", "kind": "entrypoint" },
    { "id": "extractor", "label": "Extractor", "lane": "compute", "kind": "llm", "risk": "medium" },
    { "id": "validator", "label": "Validation gate", "lane": "validation", "kind": "validator", "risk": "high" },
    { "id": "write", "label": "Durable write", "lane": "storage", "kind": "database" }
  ],
  "edges": [
    { "id": "request-extractor", "from": "request", "to": "extractor", "label": "source context", "kind": "data" },
    { "id": "extractor-validator", "from": "extractor", "to": "validator", "label": "candidate output" },
    { "id": "validator-write", "from": "validator", "to": "write", "label": "approved only", "kind": "write", "criticality": "high" }
  ]
}
```

Then run:

```sh
dia draft scraper-pipeline /tmp/scraper-pipeline.draft.json
dia validate scraper-pipeline
dia dev --status
dia dev scraper-pipeline --port 4321
```

`dia draft` creates or updates:

```txt
.diagramaestro/artifacts/scraper-pipeline/
  manifest.yaml
  sections/intro.mdx
  data/decision-brief.json
  data/architecture-map.json
```

The fuller starter is still available:

```sh
dia new scraper-pipeline
```

Open:

```txt
http://127.0.0.1:4321/
http://127.0.0.1:4321/scraper-pipeline/
```

If port `4321` is busy, use another port:

```sh
dia dev scraper-pipeline --port 4322
```

## Use With Codex Or Claude Code

After `dia init`, start a fresh agent session in the target project and ask for
the artifact you want. Example:

```txt
Use dia to create an architecture map for this pipeline.
Focus on the decision: where can invalid data reach publication,
and which path mutates durable state?
```

For a visual workflow, ask for that explicitly:

```txt
Use dia to create a workflow diagram for this pipeline.
Show the happy path, validation gate, failure exits, and durable writes.
```

The installed skill tells agents to:

- create or edit artifacts under `.diagramaestro/artifacts/<slug>`
- use `dia workflow` for workflow, flow, process, pipeline, or "how does this
  work" requests
- use `dia draft` for first-pass architecture diagrams
- use `architecture_map` for architecture decision artifacts
- use `decision_brief` to state the question, recommendation, and tradeoffs
- validate with `dia validate`
- reuse a running `dia dev` server and give you the root navigation URL
- rely on automatic source snapshots for history
- avoid editing generated output in `.diagramaestro/dist` or
  `.diagramaestro/exports`

Restart long-running Codex or Claude Code sessions after updating Dia or running
`dia init`; otherwise the agent may keep using older skill instructions from
context.

## Create A Lightweight Report

If you want the older report-style starter instead of an architecture map:

```sh
dia new rate-limiter --template report
```

Use this for structured reports, explainers, small comparisons, annotated code,
or patchable data pages that do not need a Sprotty architecture map.

## Browse Local Artifacts

Start the dev server without a slug to browse every artifact in the project:

```sh
dia dev --port 4321
```

Open:

```txt
http://127.0.0.1:4321/
```

The navigation page lists every artifact, validation status, last source
modification time, and version count. `dia dev <slug>` still works, but it now
serves the navigation page too and highlights the selected artifact.

`dia dev` is idempotent. If a Dia dev server is already running for the project,
another `dia dev` call prints the existing URL and exits instead of starting a
second server:

```sh
dia dev --status
dia dev scraper-pipeline --port 4321
```

Use `--force` only when you intentionally want a separate server:

```sh
dia dev scraper-pipeline --port 4322 --force
```

For normal diagram updates, leave the dev server running and edit the artifact
source files. The browser page hot-reloads from `.diagramaestro/artifacts/<slug>`.

`dia build <slug>` is useful for static output verification, but it is not
required for normal dev-preview updates.

## View Diagram History

Dia stores project-local source snapshots under:

```txt
.diagramaestro/history/<slug>/
```

Snapshots are created automatically after:

- `dia new <slug>`
- `dia patch <slug> patch.json`
- `dia build <slug>`
- valid source changes while `dia dev` is running

Unchanged automatic snapshots are deduped. Manual snapshots are available when
you want a named checkpoint:

```sh
dia snapshot scraper-pipeline --label "before replacing validator"
dia history scraper-pipeline
```

In the browser, open:

```txt
http://127.0.0.1:4321/history/scraper-pipeline/
```

The history page shows a timeline, changed source files, and side-by-side
rendered previews of the latest versions.

## Export A Single HTML File

For sharing outside the project:

```sh
dia export scraper-pipeline --single-html
```

Dia writes:

```txt
.diagramaestro/exports/scraper-pipeline.html
```

The export is compiled from source files. Keep editing the files under
`.diagramaestro/artifacts/<slug>`, then export again when needed.

## Patch Structured Data

Dia can apply JSON Patch envelopes to artifact JSON/YAML files:

```json
{
  "schemaVersion": 1,
  "artifact": "scraper-pipeline",
  "edits": [
    {
      "target": "data/findings.json",
      "patch": [
        {
          "op": "replace",
          "path": "/items/byId/stable-ids/severity",
          "value": "medium"
        }
      ]
    }
  ]
}
```

Apply it safely:

```sh
dia patch scraper-pipeline patch.json --dry-run
dia patch scraper-pipeline patch.json
dia validate scraper-pipeline
```

Prefer keyed objects with stable IDs over anonymous arrays so patches remain
reviewable and avoid index-shift bugs.

## Source Contract

Agents and humans should edit:

```txt
.diagramaestro/artifacts/<slug>/manifest.yaml
.diagramaestro/artifacts/<slug>/sections/*.mdx
.diagramaestro/artifacts/<slug>/data/*.json
.diagramaestro/artifacts/<slug>/snippets/*
.diagramaestro/artifacts/<slug>/assets/*
```

Do not edit generated output:

```txt
.diagramaestro/dist/
.diagramaestro/exports/
.diagramaestro/.build/
```

`dia init` adds those generated directories to the target project's
`.gitignore`. It does not ignore `.diagramaestro/history/`, so version history
can be committed with the artifact source when that is useful.

## CLI Reference

```sh
dia init
dia workflow <slug> <spec-file>
dia draft <slug> <spec-file>
dia draft <slug> <spec-file> --kind workflow
dia new <slug>
dia new <slug> --template report
dia validate [slug]
dia build <slug>
dia dev --status
dia dev --port 4321
dia dev <slug> --port 4321
dia dev <slug> --port 4322 --force
dia snapshot <slug> --label "checkpoint"
dia history [slug]
dia export <slug> --single-html
dia patch <slug> patch.json
dia patch <slug> patch.json --dry-run
```

## Develop Diagramaestro

Useful commands inside this repo:

```sh
pnpm install
pnpm test
pnpm typecheck
pnpm build
pnpm link --global
```

For quick local CLI iteration without linking:

```sh
pnpm dev:cli -- --help
```
