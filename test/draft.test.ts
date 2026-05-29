import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readStructuredFile } from "../src/core/io.js";
import { artifactRoot } from "../src/core/paths.js";
import { initProject } from "../src/core/templates.js";
import { validateArtifacts } from "../src/core/validate.js";
import { writeArchitectureDraft, writeWorkflowDraft } from "../src/core/draft.js";

const baseSpec = {
  schemaVersion: 1,
  title: "Scraper Pipeline Architecture",
  description: "Fast draft of validation and write boundaries.",
  question: "Where can invalid data reach publication?",
  recommendation: "Keep deterministic validation before durable writes.",
  lanes: [
    { id: "input", label: "Input", tone: "input" },
    { id: "compute", label: "Compute", tone: "compute" },
    { id: "validation", label: "Validation", tone: "risk" },
    { id: "storage", label: "Storage", tone: "storage" }
  ],
  nodes: [
    { id: "request", label: "Refresh request", lane: "input", kind: "entrypoint" },
    { id: "extractor", label: "Extractor", lane: "compute", kind: "llm", risk: "medium" },
    { id: "validator", label: "Validation gate", lane: "validation", kind: "validator", risk: "high" },
    { id: "write", label: "Durable write", lane: "storage", kind: "database" }
  ],
  edges: [
    { id: "request-extractor", from: "request", to: "extractor", label: "source context", kind: "data" },
    { id: "extractor-validator", from: "extractor", to: "validator", label: "candidate output" },
    { id: "validator-write", from: "validator", to: "write", label: "approved only", kind: "write" }
  ]
} as const;

const baseWorkflowSpec = {
  schemaVersion: 1,
  title: "Scraper Workflow",
  question: "How does scraped data reach publication?",
  lanes: [
    { id: "trigger", label: "Trigger", tone: "input" },
    { id: "extract", label: "Extract", tone: "compute" },
    { id: "gate", label: "Gate", tone: "risk" },
    { id: "write", label: "Write", tone: "storage" }
  ],
  steps: [
    { id: "start", label: "Start refresh", lane: "trigger", kind: "start" },
    { id: "fetch", label: "Fetch sources", lane: "extract", kind: "external" },
    { id: "validate", label: "Validate result", lane: "gate", kind: "decision", status: "warning" },
    { id: "store", label: "Write rows", lane: "write", kind: "write" }
  ],
  transitions: [
    { id: "start-fetch", from: "start", to: "fetch", label: "request", kind: "control" },
    { id: "fetch-validate", from: "fetch", to: "validate", label: "candidate", kind: "data" },
    { id: "validate-store", from: "validate", to: "store", label: "approved", kind: "write", criticality: "high" }
  ]
} as const;

describe("architecture drafts", () => {
  it("creates a valid minimal architecture artifact from a compact spec", async () => {
    const projectRoot = await makeProject();

    await writeArchitectureDraft(projectRoot, "scraper-pipeline", baseSpec);

    const validation = await validateArtifacts(projectRoot, "scraper-pipeline");
    expect(validation.ok).toBe(true);
    const map = await readStructuredFile(
      path.join(artifactRoot(projectRoot, "scraper-pipeline"), "data/architecture-map.json")
    );
    expect(map).toMatchObject({
      lanes: {
        order: ["input", "compute", "validation", "storage"]
      },
      nodes: {
        order: ["request", "extractor", "validator", "write"]
      },
      edges: {
        order: ["request-extractor", "extractor-validator", "validator-write"]
      }
    });
  });

  it("updates an existing draft without requiring generated output", async () => {
    const projectRoot = await makeProject();
    await writeArchitectureDraft(projectRoot, "scraper-pipeline", baseSpec);

    await writeArchitectureDraft(projectRoot, "scraper-pipeline", {
      ...baseSpec,
      title: "Updated Pipeline Architecture",
      nodes: [
        ...baseSpec.nodes,
        { id: "audit", label: "Audit trail", lane: "storage", kind: "storage" }
      ],
      edges: [
        ...baseSpec.edges,
        { id: "write-audit", from: "write", to: "audit", label: "evidence", kind: "write" }
      ]
    });

    const map = await readStructuredFile(
      path.join(artifactRoot(projectRoot, "scraper-pipeline"), "data/architecture-map.json")
    );
    expect(map).toMatchObject({
      title: "Updated Pipeline Architecture",
      nodes: {
        order: ["request", "extractor", "validator", "write", "audit"]
      }
    });
    await expect(fs.stat(path.join(projectRoot, ".diagramaestro/dist/scraper-pipeline"))).rejects.toMatchObject({
      code: "ENOENT"
    });
  });

  it("rejects duplicate ids", async () => {
    const projectRoot = await makeProject();

    await expect(
      writeArchitectureDraft(projectRoot, "bad-draft", {
        ...baseSpec,
        lanes: [
          { id: "input", label: "Input", tone: "input" },
          { id: "input", label: "Duplicate", tone: "compute" }
        ]
      })
    ).rejects.toThrow("duplicate lanes id 'input'");
  });

  it("rejects references to missing ids", async () => {
    const projectRoot = await makeProject();

    await expect(
      writeArchitectureDraft(projectRoot, "bad-draft", {
        ...baseSpec,
        edges: [{ id: "missing", from: "request", to: "publish", label: "bad edge" }]
      })
    ).rejects.toThrow("missing to node 'publish'");
  });
});

describe("workflow drafts", () => {
  it("creates a visual-first workflow artifact from a compact spec", async () => {
    const projectRoot = await makeProject();

    await writeWorkflowDraft(projectRoot, "scraper-workflow", baseWorkflowSpec);

    const validation = await validateArtifacts(projectRoot, "scraper-workflow");
    expect(validation.ok).toBe(true);
    const manifest = await readStructuredFile(path.join(artifactRoot(projectRoot, "scraper-workflow"), "manifest.yaml"));
    expect(manifest).toMatchObject({
      blocks: {
        order: ["workflow"],
        byId: {
          workflow: {
            type: "workflow_map",
            data: "data/workflow-map.json"
          }
        }
      }
    });

    const map = await readStructuredFile(
      path.join(artifactRoot(projectRoot, "scraper-workflow"), "data/workflow-map.json")
    );
    expect(map).toMatchObject({
      lanes: {
        order: ["trigger", "extract", "gate", "write"]
      },
      steps: {
        order: ["start", "fetch", "validate", "store"]
      },
      transitions: {
        order: ["start-fetch", "fetch-validate", "validate-store"]
      }
    });
    await expect(fs.stat(path.join(projectRoot, ".diagramaestro/artifacts/scraper-workflow/sections/intro.mdx"))).rejects.toMatchObject({
      code: "ENOENT"
    });
  });

  it("rejects workflow labels that are too long for canvas rendering", async () => {
    const projectRoot = await makeProject();

    await expect(
      writeWorkflowDraft(projectRoot, "bad-workflow", {
        ...baseWorkflowSpec,
        steps: [
          ...baseWorkflowSpec.steps,
          {
            id: "too-long",
            label: "This label is far too long to be useful inside a visual workflow node",
            lane: "gate",
            kind: "process"
          }
        ]
      })
    ).rejects.toThrow("32 characters");
  });

  it("rejects workflow references to missing steps", async () => {
    const projectRoot = await makeProject();

    await expect(
      writeWorkflowDraft(projectRoot, "bad-workflow", {
        ...baseWorkflowSpec,
        transitions: [{ id: "missing", from: "start", to: "publish", label: "bad" }]
      })
    ).rejects.toThrow("missing to step 'publish'");
  });
});

async function makeProject(): Promise<string> {
  const projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), "diagramaestro-draft-test-"));
  await initProject(projectRoot);
  return projectRoot;
}
