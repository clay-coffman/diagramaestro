import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { validateArtifacts } from "../src/core/validate.js";
import { makeProject } from "./helpers.js";

describe("validateArtifacts", () => {
  it("accepts a generated artifact", async () => {
    const { projectRoot, slug } = await makeProject();

    const result = await validateArtifacts(projectRoot, slug);

    expect(result.ok).toBe(true);
    expect(result.issues.filter((issue) => issue.level === "error")).toHaveLength(0);
  });

  it("rejects duplicate block ids in order", async () => {
    const { projectRoot, artifactRoot, slug } = await makeProject();
    const manifestPath = path.join(artifactRoot, "manifest.yaml");
    const manifest = await fs.readFile(manifestPath, "utf8");
    await fs.writeFile(manifestPath, manifest.replace("    - decision", "    - overview"));

    const result = await validateArtifacts(projectRoot, slug);

    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.message.includes("Duplicate block id"))).toBe(true);
  });

  it("rejects keyed collection items whose id does not match the key", async () => {
    const { projectRoot, artifactRoot, slug } = await makeProject();
    const findingsPath = path.join(artifactRoot, "data/findings.json");
    const findings = JSON.parse(await fs.readFile(findingsPath, "utf8"));
    findings.items.byId["stable-ids"].id = "different";
    await fs.writeFile(findingsPath, `${JSON.stringify(findings, null, 2)}\n`);

    const result = await validateArtifacts(projectRoot, slug);

    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.message.includes("must match its key"))).toBe(true);
  });
});
