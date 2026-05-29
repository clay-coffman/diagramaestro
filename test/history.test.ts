import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createArtifactSnapshot,
  historyVersionManifestPath,
  readArtifactHistory,
  snapshotValidArtifact
} from "../src/core/history.js";
import { makeProject } from "./helpers.js";

describe("artifact history", () => {
  it("creates a source snapshot with copied artifact files", async () => {
    const { projectRoot, slug } = await makeProject();

    const result = await createArtifactSnapshot(projectRoot, slug, {
      reason: "manual",
      label: "Initial checkpoint"
    });

    expect(result.created).toBe(true);
    expect(result.entry.changedFiles).toContain("manifest.yaml");
    await expect(fs.stat(historyVersionManifestPath(projectRoot, slug, result.entry.id))).resolves.toBeTruthy();
    const history = await readArtifactHistory(projectRoot, slug);
    expect(history.entries).toHaveLength(1);
    expect(history.entries[0].label).toBe("Initial checkpoint");
  });

  it("dedupes unchanged automatic snapshots", async () => {
    const { projectRoot, slug } = await makeProject();

    const first = await createArtifactSnapshot(projectRoot, slug, { reason: "build", label: "Build" });
    const second = await createArtifactSnapshot(projectRoot, slug, { reason: "build", label: "Build" });

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.entry.id).toBe(first.entry.id);
    const history = await readArtifactHistory(projectRoot, slug);
    expect(history.entries).toHaveLength(1);
  });

  it("records changed source files", async () => {
    const { projectRoot, artifactRoot, slug } = await makeProject();
    await createArtifactSnapshot(projectRoot, slug, { reason: "build", label: "Build" });

    await fs.writeFile(path.join(artifactRoot, "sections/intro.mdx"), "# Updated\n");
    const second = await createArtifactSnapshot(projectRoot, slug, { reason: "build", label: "Build" });

    expect(second.created).toBe(true);
    expect(second.entry.changedFiles).toEqual(["sections/intro.mdx"]);
  });

  it("skips invalid artifacts through the valid snapshot helper", async () => {
    const { projectRoot, artifactRoot, slug } = await makeProject();
    await fs.writeFile(path.join(artifactRoot, "manifest.yaml"), "schemaVersion: 2\n");

    const result = await snapshotValidArtifact(projectRoot, slug, {
      reason: "dev",
      label: "Dev change"
    });

    expect(result).toBeUndefined();
    const history = await readArtifactHistory(projectRoot, slug);
    expect(history.entries).toHaveLength(0);
  });
});
