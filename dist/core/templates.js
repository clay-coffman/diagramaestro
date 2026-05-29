import fs from "node:fs/promises";
import path from "node:path";
import { ARTIFACTS_DIR, MANIFEST_FILE } from "./constants.js";
import { ensureDir, pathExists } from "./io.js";
import { getProjectPaths, normalizeSlug } from "./paths.js";
export async function initProject(projectRoot) {
    const paths = getProjectPaths(projectRoot);
    await Promise.all([
        ensureDir(paths.artifactsDir),
        ensureDir(paths.distDir),
        ensureDir(paths.exportsDir),
        ensureDir(paths.buildDir),
        ensureDir(paths.historyDir)
    ]);
}
export async function createArtifact(projectRoot, slugInput, options = {}) {
    const slug = normalizeSlug(slugInput);
    const template = options.template ?? "architecture";
    const root = path.join(getProjectPaths(projectRoot).artifactsDir, slug);
    if (await pathExists(root)) {
        throw new Error(`Artifact already exists: ${slug}`);
    }
    await ensureDir(path.join(root, "sections"));
    await ensureDir(path.join(root, "data"));
    await ensureDir(path.join(root, "snippets"));
    await ensureDir(path.join(root, "assets"));
    if (template === "report") {
        await writeReportArtifact(root, slug);
    }
    else {
        await writeArchitectureArtifact(root, slug);
    }
    return root;
}
export function artifactSourceRoot(projectRoot) {
    return path.join(projectRoot, ARTIFACTS_DIR);
}
async function writeArchitectureArtifact(root, slug) {
    await Promise.all([
        fs.writeFile(path.join(root, MANIFEST_FILE), architectureManifestTemplate(slug)),
        fs.writeFile(path.join(root, "sections/intro.mdx"), architectureIntroTemplate(slug)),
        fs.writeFile(path.join(root, "data/decision-brief.json"), decisionBriefTemplate()),
        fs.writeFile(path.join(root, "data/architecture-map.json"), architectureMapTemplate()),
        fs.writeFile(path.join(root, "data/findings.json"), findingsTemplate()),
        fs.writeFile(path.join(root, "data/code-annotations.json"), architectureAnnotationsTemplate()),
        fs.writeFile(path.join(root, "snippets/example.ts"), architectureSnippetTemplate())
    ]);
}
async function writeReportArtifact(root, slug) {
    await Promise.all([
        fs.writeFile(path.join(root, MANIFEST_FILE), reportManifestTemplate(slug)),
        fs.writeFile(path.join(root, "sections/intro.mdx"), introTemplate(slug)),
        fs.writeFile(path.join(root, "data/callout.json"), calloutTemplate()),
        fs.writeFile(path.join(root, "data/comparison.json"), comparisonTemplate()),
        fs.writeFile(path.join(root, "data/findings.json"), findingsTemplate()),
        fs.writeFile(path.join(root, "data/flow.json"), flowTemplate()),
        fs.writeFile(path.join(root, "data/code-annotations.json"), annotationsTemplate()),
        fs.writeFile(path.join(root, "data/diff.json"), diffTemplate()),
        fs.writeFile(path.join(root, "data/playground-defaults.json"), playgroundTemplate()),
        fs.writeFile(path.join(root, "snippets/example.ts"), snippetTemplate())
    ]);
}
function architectureManifestTemplate(slug) {
    const title = titleize(slug);
    return `schemaVersion: 1
title: "${title}"
description: "Decision-grade architecture artifact rendered from structured source files."
theme: "technical-report"

blocks:
  order:
    - overview
    - decision
    - architecture
    - risks
    - code-path
  byId:
    overview:
      type: markdown
      source: sections/intro.mdx
    decision:
      type: decision_brief
      data: data/decision-brief.json
    architecture:
      type: architecture_map
      title: "Architecture Map"
      data: data/architecture-map.json
      renderer: sprotty
    risks:
      type: decision_matrix
      data: data/findings.json
    code-path:
      type: annotated_code
      source: snippets/example.ts
      annotations: data/code-annotations.json
`;
}
function reportManifestTemplate(slug) {
    const title = titleize(slug);
    return `schemaVersion: 1
title: "${title}"
description: "A local artifact rendered from structured source files."
theme: "technical-report"

blocks:
  order:
    - overview
    - status
    - tradeoffs
    - risks
    - flow
    - code-path
    - diff
    - playground
  byId:
    overview:
      type: markdown
      source: sections/intro.mdx
    status:
      type: callout
      data: data/callout.json
    tradeoffs:
      type: comparison_grid
      data: data/comparison.json
    risks:
      type: decision_matrix
      data: data/findings.json
    flow:
      type: flow_diagram
      data: data/flow.json
    code-path:
      type: annotated_code
      source: snippets/example.ts
      annotations: data/code-annotations.json
    diff:
      type: diff_viewer
      data: data/diff.json
    playground:
      type: interactive_playground
      data: data/playground-defaults.json
      client: true
`;
}
function introTemplate(slug) {
    return `# ${titleize(slug)}

This artifact is edited through small source files and rendered to disposable HTML.

Use this section for narrative context. Keep structured findings, diagrams, and
interactive defaults in the adjacent JSON files so future edits stay reviewable.
`;
}
function architectureIntroTemplate(slug) {
    return `# ${titleize(slug)}

This artifact should answer one architecture decision question. Keep the prose short;
put systems, gates, data stores, humans, failure paths, and write boundaries in the
architecture map data so the browser can render an inspectable decision surface.
`;
}
function decisionBriefTemplate() {
    return `${JSON.stringify({
        question: "What architecture decision should this artifact make easier?",
        recommendation: "Use the architecture map to compare the default path, failure paths, and write boundaries before changing the system.",
        confidence: "medium",
        rationale: "A useful architecture artifact should expose tradeoffs and risks that are hard to see in prose alone.",
        options: {
            order: ["structured-map", "markdown-only"],
            byId: {
                "structured-map": {
                    id: "structured-map",
                    label: "Structured architecture map",
                    summary: "Render lanes, nodes, edges, gates, and risks as an inspectable browser diagram.",
                    status: "recommended",
                    consequence: "Agents edit small JSON records while the browser carries the visual reasoning surface."
                },
                "markdown-only": {
                    id: "markdown-only",
                    label: "Markdown-only summary",
                    summary: "Keep the explanation as prose with maybe a simple list of steps.",
                    status: "rejected",
                    consequence: "This is easy to produce but fails when relationships, branches, and write boundaries matter."
                }
            }
        },
        openQuestions: {
            order: ["decision-owner"],
            byId: {
                "decision-owner": {
                    id: "decision-owner",
                    question: "Who owns the final tradeoff this diagram is meant to clarify?"
                }
            }
        },
        linkedNodeIds: ["entrypoint", "validation-gate", "write-boundary"]
    }, null, 2)}\n`;
}
function architectureMapTemplate() {
    return `${JSON.stringify({
        schemaVersion: 1,
        title: "Decision-grade pipeline architecture",
        question: "Where do data, validation, failure handling, and writes cross architectural boundaries?",
        lanes: {
            order: ["input", "compute", "validation", "storage", "human"],
            byId: {
                input: {
                    id: "input",
                    label: "Inputs",
                    detail: "Requests, source material, and trigger context",
                    tone: "input"
                },
                compute: {
                    id: "compute",
                    label: "Compute",
                    detail: "Application and model-driven processing",
                    tone: "compute"
                },
                validation: {
                    id: "validation",
                    label: "Validation Gates",
                    detail: "Deterministic and reviewable pass/fail checks",
                    tone: "risk"
                },
                storage: {
                    id: "storage",
                    label: "Storage",
                    detail: "Durable writes, audit records, and exported state",
                    tone: "storage"
                },
                human: {
                    id: "human",
                    label: "Human Review",
                    detail: "Manual or operational decisions",
                    tone: "human"
                }
            }
        },
        nodes: {
            order: [
                "entrypoint",
                "collector",
                "model-extraction",
                "validation-gate",
                "soft-fail-review",
                "write-boundary",
                "audit-store",
                "hard-fail"
            ],
            byId: {
                entrypoint: {
                    id: "entrypoint",
                    label: "Pipeline entrypoint",
                    lane: "input",
                    kind: "entrypoint",
                    detail: "User action, job, or agent request starts the flow.",
                    status: "normal",
                    sourceRefs: ["manifest.yaml"]
                },
                collector: {
                    id: "collector",
                    label: "Evidence collector",
                    lane: "compute",
                    kind: "service",
                    detail: "Fetches and normalizes source material before extraction.",
                    status: "normal",
                    sourceRefs: []
                },
                "model-extraction": {
                    id: "model-extraction",
                    label: "Model extraction",
                    lane: "compute",
                    kind: "llm",
                    detail: "Turns evidence into candidate structured output.",
                    status: "warning",
                    risk: "medium",
                    sourceRefs: []
                },
                "validation-gate": {
                    id: "validation-gate",
                    label: "Validation gate",
                    lane: "validation",
                    kind: "validator",
                    detail: "Blocks malformed, unsupported, or unsafe output before writes.",
                    status: "warning",
                    risk: "high",
                    sourceRefs: ["data/findings.json"]
                },
                "soft-fail-review": {
                    id: "soft-fail-review",
                    label: "Soft-fail review",
                    lane: "human",
                    kind: "human",
                    detail: "Uncertain outputs continue only with explicit review state.",
                    status: "warning",
                    risk: "medium",
                    sourceRefs: []
                },
                "write-boundary": {
                    id: "write-boundary",
                    label: "Write boundary",
                    lane: "storage",
                    kind: "database",
                    detail: "Only validated output can update durable application state.",
                    status: "success",
                    risk: "low",
                    sourceRefs: []
                },
                "audit-store": {
                    id: "audit-store",
                    label: "Audit store",
                    lane: "storage",
                    kind: "storage",
                    detail: "Captures evidence and extraction metadata for later review.",
                    status: "normal",
                    sourceRefs: []
                },
                "hard-fail": {
                    id: "hard-fail",
                    label: "Hard fail",
                    lane: "validation",
                    kind: "failure",
                    detail: "Critical validation failure exits without mutating live state.",
                    status: "danger",
                    risk: "high",
                    sourceRefs: ["data/findings.json"]
                }
            }
        },
        edges: {
            order: [
                "entry-collector",
                "collector-extraction",
                "extraction-validation",
                "validation-write",
                "validation-hard-fail",
                "validation-soft-review",
                "review-write",
                "write-audit"
            ],
            byId: {
                "entry-collector": {
                    id: "entry-collector",
                    from: "entrypoint",
                    to: "collector",
                    label: "request context",
                    kind: "control",
                    outcome: "neutral",
                    criticality: "medium",
                    sourceRefs: []
                },
                "collector-extraction": {
                    id: "collector-extraction",
                    from: "collector",
                    to: "model-extraction",
                    label: "normalized evidence",
                    kind: "data",
                    outcome: "neutral",
                    criticality: "medium",
                    sourceRefs: []
                },
                "extraction-validation": {
                    id: "extraction-validation",
                    from: "model-extraction",
                    to: "validation-gate",
                    label: "candidate output",
                    kind: "data",
                    outcome: "neutral",
                    criticality: "high",
                    sourceRefs: []
                },
                "validation-write": {
                    id: "validation-write",
                    from: "validation-gate",
                    to: "write-boundary",
                    label: "approved",
                    kind: "write",
                    outcome: "success",
                    criticality: "high",
                    sourceRefs: []
                },
                "validation-hard-fail": {
                    id: "validation-hard-fail",
                    from: "validation-gate",
                    to: "hard-fail",
                    label: "critical issue",
                    kind: "failure",
                    outcome: "hard_fail",
                    criticality: "high",
                    sourceRefs: ["data/findings.json"]
                },
                "validation-soft-review": {
                    id: "validation-soft-review",
                    from: "validation-gate",
                    to: "soft-fail-review",
                    label: "uncertain",
                    kind: "review",
                    outcome: "soft_fail",
                    criticality: "medium",
                    sourceRefs: []
                },
                "review-write": {
                    id: "review-write",
                    from: "soft-fail-review",
                    to: "write-boundary",
                    label: "accepted with review state",
                    kind: "write",
                    outcome: "success",
                    criticality: "medium",
                    sourceRefs: []
                },
                "write-audit": {
                    id: "write-audit",
                    from: "write-boundary",
                    to: "audit-store",
                    label: "evidence trail",
                    kind: "write",
                    outcome: "success",
                    criticality: "medium",
                    sourceRefs: []
                }
            }
        },
        groups: {
            order: ["publishable-path"],
            byId: {
                "publishable-path": {
                    id: "publishable-path",
                    label: "Publishable path",
                    nodeIds: ["validation-gate", "write-boundary", "audit-store"],
                    detail: "The only path that should mutate durable state.",
                    tone: "storage"
                }
            }
        },
        views: {
            order: ["default", "failure-paths", "write-boundaries", "human-review"],
            byId: {
                default: {
                    id: "default",
                    label: "Default",
                    description: "Full pipeline with validation and write boundaries visible.",
                    emphasizeNodeIds: ["validation-gate", "write-boundary"],
                    emphasizeEdgeIds: ["validation-write"]
                },
                "failure-paths": {
                    id: "failure-paths",
                    label: "Failure paths",
                    description: "Highlights hard and soft failure routes.",
                    includeNodeIds: ["model-extraction", "validation-gate", "hard-fail", "soft-fail-review"],
                    includeEdgeIds: ["extraction-validation", "validation-hard-fail", "validation-soft-review"],
                    emphasizeNodeIds: ["validation-gate", "hard-fail"],
                    emphasizeEdgeIds: ["validation-hard-fail", "validation-soft-review"]
                },
                "write-boundaries": {
                    id: "write-boundaries",
                    label: "Write boundaries",
                    description: "Shows the approved routes that can mutate durable state.",
                    includeNodeIds: ["validation-gate", "soft-fail-review", "write-boundary", "audit-store"],
                    includeEdgeIds: ["validation-write", "review-write", "write-audit"],
                    emphasizeNodeIds: ["write-boundary", "audit-store"],
                    emphasizeEdgeIds: ["validation-write", "review-write", "write-audit"]
                },
                "human-review": {
                    id: "human-review",
                    label: "Human review",
                    description: "Shows the operational review path for uncertain output.",
                    includeNodeIds: ["validation-gate", "soft-fail-review", "write-boundary"],
                    includeEdgeIds: ["validation-soft-review", "review-write"],
                    emphasizeNodeIds: ["soft-fail-review"],
                    emphasizeEdgeIds: ["validation-soft-review"]
                }
            }
        },
        legend: {
            order: ["hard-fail", "soft-fail", "write"],
            byId: {
                "hard-fail": {
                    id: "hard-fail",
                    label: "Hard fail",
                    description: "Critical route that exits without writing."
                },
                "soft-fail": {
                    id: "soft-fail",
                    label: "Soft fail",
                    description: "Uncertain route that requires review state."
                },
                write: {
                    id: "write",
                    label: "Write",
                    description: "Route that mutates durable state."
                }
            }
        }
    }, null, 2)}\n`;
}
function calloutTemplate() {
    return `${JSON.stringify({
        id: "editing-contract",
        tone: "info",
        title: "Source files are the contract",
        body: "Agents should edit manifest, MDX, JSON data, and snippets. Generated HTML is disposable."
    }, null, 2)}\n`;
}
function comparisonTemplate() {
    return `${JSON.stringify({
        columns: {
            order: ["source", "review", "render"],
            byId: {
                source: { id: "source", label: "Source" },
                review: { id: "review", label: "Review" },
                render: { id: "render", label: "Render" }
            }
        },
        rows: {
            order: ["single-html", "diagramaestro"],
            byId: {
                "single-html": {
                    id: "single-html",
                    label: "Single HTML",
                    cells: {
                        source: "Everything in one file",
                        review: "Noisy diffs",
                        render: "Direct browser surface"
                    }
                },
                diagramaestro: {
                    id: "diagramaestro",
                    label: "Diagramaestro",
                    cells: {
                        source: "Manifest plus content files",
                        review: "Small, typed changes",
                        render: "Compiled static HTML"
                    }
                }
            }
        }
    }, null, 2)}\n`;
}
function findingsTemplate() {
    return `${JSON.stringify({
        items: {
            order: ["stable-ids", "patchable-data"],
            byId: {
                "stable-ids": {
                    id: "stable-ids",
                    severity: "high",
                    title: "Use stable IDs for reviewable edits",
                    rationale: "Patch-based updates are safer when blocks and rows are keyed by ID instead of array index.",
                    status: "required"
                },
                "patchable-data": {
                    id: "patchable-data",
                    severity: "medium",
                    title: "Keep structured data separate from prose",
                    rationale: "JSON and YAML data can be validated and patched before the renderer builds HTML.",
                    status: "default"
                }
            }
        }
    }, null, 2)}\n`;
}
function flowTemplate() {
    return `${JSON.stringify({
        nodes: {
            order: ["edit", "validate", "render", "export"],
            byId: {
                edit: { id: "edit", label: "Edit sources", detail: "Manifest, MDX, JSON, snippets" },
                validate: { id: "validate", label: "Validate", detail: "Schemas and path safety" },
                render: { id: "render", label: "Render", detail: "Astro static HTML" },
                export: { id: "export", label: "Export", detail: "Optional single file" }
            }
        },
        edges: {
            order: ["edit-validate", "validate-render", "render-export"],
            byId: {
                "edit-validate": { id: "edit-validate", from: "edit", to: "validate", label: "check" },
                "validate-render": { id: "validate-render", from: "validate", to: "render", label: "build" },
                "render-export": { id: "render-export", from: "render", to: "export", label: "share" }
            }
        }
    }, null, 2)}\n`;
}
function annotationsTemplate() {
    return `${JSON.stringify({
        annotations: {
            order: ["schema-first", "small-output"],
            byId: {
                "schema-first": {
                    id: "schema-first",
                    line: 1,
                    title: "Typed defaults",
                    note: "The snippet is intentionally small; production artifacts should keep runnable examples separate from prose."
                },
                "small-output": {
                    id: "small-output",
                    line: 7,
                    title: "Small return surface",
                    note: "Structured output is easier for an agent to patch and validate."
                }
            }
        }
    }, null, 2)}\n`;
}
function architectureAnnotationsTemplate() {
    return `${JSON.stringify({
        annotations: {
            order: ["gate-before-write", "audit-after-write"],
            byId: {
                "gate-before-write": {
                    id: "gate-before-write",
                    line: 7,
                    title: "Validation owns the write boundary",
                    note: "The architecture map should make the critical no-write condition visible before any durable mutation."
                },
                "audit-after-write": {
                    id: "audit-after-write",
                    line: 15,
                    title: "Audit data is separate from publishable state",
                    note: "Evidence and extraction metadata can be written after the main state transition is accepted."
                }
            }
        }
    }, null, 2)}\n`;
}
function diffTemplate() {
    return `${JSON.stringify({
        language: "ts",
        beforeTitle: "Before",
        afterTitle: "After",
        before: "export const mode = 'html';\\nexport const editable = false;\\n",
        after: "export const mode = 'structured-source';\\nexport const editable = true;\\n"
    }, null, 2)}\n`;
}
function playgroundTemplate() {
    return `${JSON.stringify({
        title: "Patch Export Playground",
        target: "data/playground-defaults.json",
        controls: {
            order: ["density", "confidence"],
            byId: {
                density: {
                    id: "density",
                    label: "Visual density",
                    path: "/controls/byId/density/value",
                    min: 1,
                    max: 10,
                    step: 1,
                    value: 7
                },
                confidence: {
                    id: "confidence",
                    label: "Confidence",
                    path: "/controls/byId/confidence/value",
                    min: 0,
                    max: 1,
                    step: 0.05,
                    value: 0.85
                }
            }
        },
        notes: "Changing these controls exports JSON Patch instead of rewriting the artifact."
    }, null, 2)}\n`;
}
function snippetTemplate() {
    return `type ArtifactMode = "html" | "structured-source";

export interface ArtifactDefaults {
  mode: ArtifactMode;
  editable: boolean;
}

export function createDefaults(): ArtifactDefaults {
  return {
    mode: "structured-source",
    editable: true
  };
}
`;
}
function architectureSnippetTemplate() {
    return `export async function runDecisionGradePipeline(input: PipelineInput) {
  const evidence = await collectEvidence(input);
  const candidate = await extractCandidate(evidence);

  const validation = validateCandidate(candidate);
  if (validation.status === "hard_fail") {
    return exitWithoutWriting(validation);
  }

  const reviewed = validation.status === "soft_fail"
    ? await requestHumanReview(candidate, validation)
    : candidate;

  const result = await writeValidatedState(reviewed);
  await recordAuditTrail({ evidence, candidate, validation, result });

  return result;
}
`;
}
function titleize(slug) {
    return slug
        .split("-")
        .filter(Boolean)
        .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
        .join(" ");
}
//# sourceMappingURL=templates.js.map