# Diagramaestro

Diagramaestro is a local artifact studio for Codex and Claude Code projects.
Agents edit durable source files under `.diagramaestro/artifacts/<slug>` and
Diagramaestro renders disposable HTML with Astro.

Core commands:

```sh
dia init
dia new rate-limiter
dia validate rate-limiter
dia dev rate-limiter
dia build rate-limiter
dia export rate-limiter --single-html
dia patch rate-limiter patch.json
```

`dia init` creates `.diagramaestro/`, updates only the project
`.gitignore`, and installs the Diagramaestro skill into project-local
`.agents/skills/diagramaestro` and `.claude/skills/diagramaestro` folders. It
does not add Diagramaestro instructions to `AGENTS.md` or `CLAUDE.md`.

Agents should edit `manifest.yaml`, `sections/*.mdx`, `data/*.json`, and
`snippets/*`. They should not edit generated output in `.diagramaestro/dist` or
`.diagramaestro/exports`.
