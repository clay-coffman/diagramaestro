---
name: diagramaestro
description: Create, edit, validate, preview, build, and export Diagramaestro artifacts. Use when the user asks for local AI artifacts, diagrams, architecture diagrams, structured reports, visual explainers, artifact pages, MDX/JSON/YAML artifact source editing, single-file HTML exports, or wants Codex/Claude to work with a `.diagramaestro/artifacts/<slug>` project instead of raw generated HTML.
---

# Diagramaestro

Diagramaestro renders durable artifact sources into disposable HTML. Treat HTML as build output; edit the small source files under `.diagramaestro/artifacts/<slug>`.

## Source Contract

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
- generated HTML
- Diagramaestro renderer/component source
- global CSS or block registry files

Use stable IDs for every artifact block and every list item. Do not make anonymous arrays the main editable structure when keyed objects are possible.

## Workflow

1. Check whether Diagramaestro is available:

   ```sh
   dia --version
   ```

2. Initialize the current project if `.diagramaestro/` does not exist:

   ```sh
   dia init
   ```

3. Create an artifact when starting from scratch. Use the architecture template for diagrams and decision artifacts:

   ```sh
   dia new <slug>
   ```

   Use the older report-style starter only when the user explicitly wants a lightweight structured report:

   ```sh
   dia new <slug> --template report
   ```

4. Inspect the manifest before editing:

   ```sh
   sed -n '1,220p' .diagramaestro/artifacts/<slug>/manifest.yaml
   find .diagramaestro/artifacts/<slug> -maxdepth 3 -type f | sort
   ```

5. Make the smallest source edit that satisfies the request.

6. Validate before reporting completion:

   ```sh
   dia validate <slug>
   ```

7. Build when rendering changed or after creating a new artifact:

   ```sh
   dia build <slug>
   ```

8. When the user asks to create a diagram, artifact, architecture diagram, report, explainer, or visual page, start the dev server after the build so the user can view it immediately:

   ```sh
   dia dev <slug> --port 4321
   ```

   The page is served at `http://127.0.0.1:4321/<slug>/`.

   Keep the dev server running if the agent environment supports background sessions. If port `4321` is busy, try `4322`, then `4323`, and report the actual URL. If the environment blocks binding a local port, request approval/escalation according to the host agent's rules and then retry.

9. Export only when the user asks for a shareable single HTML file:

   ```sh
   dia export <slug> --single-html
   ```

## Editing Rules

- For prose, edit the relevant `sections/*.mdx` file.
- For tables, matrices, diagrams, findings, playground defaults, and structured state, edit the referenced `data/*.json` file.
- For code examples, edit `snippets/*`; keep long examples out of MDX.
- For block ordering, labels, titles, or data-source paths, edit `manifest.yaml`.
- Preserve existing IDs when changing content. Add new IDs deliberately and update both `order` and `byId`.
- Keep renderer behavior stable. Only create or modify block components when the user explicitly asks for new rendering capability.

## Architecture Diagram Quality Bar

When the user asks for a diagram, architecture diagram, system map, pipeline map, data-flow map, or decision artifact, do not create a generic prose summary or a simple numbered flow. Use `architecture_map` unless the existing artifact already has a better specialized block.

Before editing files, identify the decision question the diagram should help answer. Good questions include:

- Where can invalid data reach publication?
- Which path mutates durable state?
- What fails hard, what fails soft, and who reviews it?
- Which services own data, control, validation, storage, and human review boundaries?
- What changes if we choose option A instead of option B?

An architecture map should include:

- `lanes` for meaningful boundaries such as input, application, LLM/provider, validation, storage, external systems, and human review.
- `nodes` with `kind`, `lane`, `status`, `risk`, and concrete `detail`.
- `edges` with `kind`, `outcome`, `criticality`, and labels that explain what crosses the boundary.
- `views` such as `default`, `failure-paths`, `write-boundaries`, `data-lineage`, or `human-review`.
- A `decision_brief` block that states the recommendation and tradeoffs the map supports.

Avoid artifacts that merely restate Markdown in boxes. The browser surface should reveal relationships, gates, paths, and tradeoffs that are hard to see in inline text.

## Patch-Based Structured Edits

When the user asks for machine-reviewable structured edits, create a JSON Patch envelope and apply it through Diagramaestro:

```json
{
  "schemaVersion": 1,
  "artifact": "rate-limiter",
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

Run:

```sh
dia patch <slug> patch.json --dry-run
dia patch <slug> patch.json
dia validate <slug>
```

Patch only JSON/YAML files inside the artifact root. Do not use patch paths that rely on array indexes unless there is no keyed structure available.

## Block Types

Use the existing registry first:

- `markdown`: MDX prose from `sections/*.mdx`
- `callout`: concise status or warning block
- `comparison_grid`: keyed rows and columns
- `decision_brief`: decision question, recommendation, options, and open questions
- `decision_matrix`: keyed findings with severity/rationale/status
- `flow_diagram`: keyed nodes and edges
- `architecture_map`: Sprotty-backed architecture map with lanes, nodes, edges, groups, and decision views
- `annotated_code`: snippet plus line annotations
- `diff_viewer`: before/after code or text
- `interactive_playground`: local controls that export JSON Patch

## Completion Checklist

Before final response:

- Run `dia validate <slug>`.
- Run `dia build <slug>` if rendering changed or a new artifact was created.
- For create-diagram/create-artifact requests, start `dia dev <slug> --port 4321` or the next available port and provide the localhost URL.
- Run `dia export <slug> --single-html` if the user asked for a shareable single file.
- Mention changed source files and verification commands.
- Mention whether the dev server is still running, and on which URL.
- Do not commit, rewrite history, or open PRs unless explicitly requested.
