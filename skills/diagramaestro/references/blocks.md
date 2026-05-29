# Diagramaestro Block Reference

Use the existing registry before creating renderer code:

- `markdown`: MDX prose from `sections/*.mdx`
- `callout`: concise status or warning block
- `comparison_grid`: keyed rows and columns
- `decision_brief`: decision question, recommendation, options, and open questions
- `decision_matrix`: keyed findings with severity/rationale/status
- `flow_diagram`: keyed nodes and edges
- `architecture_map`: Sprotty-backed architecture map with lanes, nodes, edges, groups, and decision views
- `workflow_map`: Sprotty-backed visual workflow with swimlanes, short labels, gates, failure exits, and inspector details
- `annotated_code`: snippet plus line annotations
- `diff_viewer`: before/after code or text
- `interactive_playground`: local controls that export JSON Patch

## Canonical Source Shape

Artifacts live under `.diagramaestro/artifacts/<slug>`:

```txt
manifest.yaml
sections/*.mdx
data/*.json
snippets/*
assets/*
```

Canonical structured data should use keyed collections:

```json
{
  "items": {
    "order": ["stable-id"],
    "byId": {
      "stable-id": {
        "id": "stable-id"
      }
    }
  }
}
```

Avoid anonymous arrays in canonical source when a keyed `order`/`byId` shape is practical.

## Patch-Based Edits

For machine-reviewable structured edits, create a JSON Patch envelope and apply it through Dia:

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
