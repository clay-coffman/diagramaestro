---
name: diagramaestro
description: Create, edit, validate, preview, and export Diagramaestro artifacts. Use when the user asks for local AI artifacts, diagrams, architecture diagrams, structured reports, visual explainers, MDX/JSON/YAML artifact source editing, single-file HTML exports, or wants Codex/Claude to work with `.diagramaestro/artifacts/<slug>` instead of raw generated HTML.
---

# Diagramaestro

Dia renders durable artifact source files into browser pages. Generated HTML is output; edit source files under `.diagramaestro/artifacts/<slug>`.

## Intent Routing

Use the workflow path when the user asks for a workflow, flow, process map, pipeline map, sequence of work, or says they want to visualize how a system works.

Use the architecture path when the user asks for an architecture decision, tradeoff, risk map, write boundary map, or decision artifact.

Do not turn a workflow request into a report. The first viewport should be the diagram, not a prose summary, decision brief, table, or code block.

## Fast Workflow Diagram

For a new workflow diagram, optimize for a useful first draft in under 60 seconds.

1. Check and initialize:

   ```sh
   dia --version
   dia init
   ```

2. Inspect only enough code/context to identify:

   - 3-6 lanes
   - 7-12 meaningful steps
   - decision gates, failure exits, external calls, durable writes, and human review points
   - 6-14 transitions

   Do not do exhaustive discovery on the first pass unless the user explicitly asks for deep analysis. Use concrete assumptions and open questions instead of spending minutes chasing every branch.

3. Write a compact workflow spec to `/tmp/<slug>.workflow.json`, then run:

   ```sh
   dia workflow <slug> /tmp/<slug>.workflow.json
   dia validate <slug>
   dia dev --status
   ```

   If no dev server is running:

   ```sh
   dia dev <slug> --port 4321
   ```

   If a server is already running, reuse it. Do not start another server.

4. Return the root navigation URL and artifact URL. The running dev server hot-reloads source changes, so normal updates do not need `dia build`.

## Compact Workflow Spec

Use this shape for `/tmp/<slug>.workflow.json`:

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

Keep canvas text short:

- lane labels: 18 characters or fewer
- step labels: 32 characters or fewer
- transition labels: 24 characters or fewer
- details belong in `summary`, `detail`, or `sourceRefs`, not in visible labels

Every lane, step, transition, and view must have a stable `id`. `dia workflow` expands arrays into canonical `order`/`byId` source files.

## Fast Architecture Draft

For an architecture decision artifact, use `dia draft`.

## Compact Architecture Spec

Use this shape for `/tmp/<slug>.draft.json`:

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

Every lane, node, edge, and view must have a stable `id`. `dia draft` expands arrays into canonical `order`/`byId` source files.

## Editing Rules

Prefer editing:

- `.diagramaestro/artifacts/<slug>/manifest.yaml`
- `.diagramaestro/artifacts/<slug>/sections/*.mdx`
- `.diagramaestro/artifacts/<slug>/data/*.json`
- `.diagramaestro/artifacts/<slug>/snippets/*`
- `.diagramaestro/artifacts/<slug>/assets/*`

Do not edit unless explicitly asked:

- `.diagramaestro/dist/`
- `.diagramaestro/exports/`
- `.diagramaestro/.build/`
- `.diagramaestro/history/`
- generated HTML
- Dia renderer/component source
- global CSS or block registry files

For updates to an existing workflow diagram, edit `data/workflow-map.json`; run `dia validate <slug>`; reuse the running dev server.

For updates to an existing architecture artifact, make the smallest direct edit to `data/architecture-map.json`, `data/decision-brief.json`, or `sections/*.mdx`; run `dia validate <slug>`; reuse the running dev server.

## When To Build Or Export

Use `dia build <slug>` only when the user asks for static built output or when you need to verify production rendering.

Use export only when the user asks for a shareable single HTML file:

```sh
dia export <slug> --single-html
```

## Quality Bar

A useful workflow map should reveal order, branches, gates, failure exits, external calls, human review, and durable writes in the browser canvas. Avoid Markdown-in-boxes.

Workflow nodes should show only a short label. Put explanations in inspector details through `summary`, `detail`, and `sourceRefs`.

A useful architecture map should reveal relationships, gates, paths, ownership, failure modes, or write boundaries that are hard to see in inline text. Avoid Markdown-in-boxes.

Good first-pass questions:

- Where can invalid data reach publication?
- Which path mutates durable state?
- What fails hard, what fails soft, and who reviews it?
- Which services own data, validation, storage, and human review boundaries?

For more block types, patch envelopes, and full artifact details, read `references/blocks.md`.

## Completion Checklist

- Run `dia validate <slug>`.
- Run `dia dev --status`; start `dia dev <slug> --port 4321` only if no server is running.
- Provide the root navigation URL and artifact URL.
- Mention changed source files and verification commands.
- Do not commit, rewrite history, or open PRs unless explicitly requested.
