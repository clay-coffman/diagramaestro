import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { applyArtifactPatch } from "../src/core/patch.js";
import { makeProject } from "./helpers.js";

describe("applyArtifactPatch", () => {
  it("applies structured patches after validation", async () => {
    const { projectRoot, artifactRoot, slug } = await makeProject();
    const patchFile = path.join(projectRoot, "patch.json");
    await fs.writeFile(
      patchFile,
      JSON.stringify(
        {
          schemaVersion: 1,
          artifact: slug,
          edits: [
            {
              target: "data/findings.json",
              patch: [
                {
                  op: "replace",
                  path: "/items/byId/stable-ids/severity",
                  value: "medium"
                }
              ]
            }
          ]
        },
        null,
        2
      )
    );

    await applyArtifactPatch(projectRoot, slug, patchFile);

    const findings = JSON.parse(await fs.readFile(path.join(artifactRoot, "data/findings.json"), "utf8"));
    expect(findings.items.byId["stable-ids"].severity).toBe("medium");
  });

  it("does not write invalid patches", async () => {
    const { projectRoot, artifactRoot, slug } = await makeProject();
    const findingsPath = path.join(artifactRoot, "data/findings.json");
    const before = await fs.readFile(findingsPath, "utf8");
    const patchFile = path.join(projectRoot, "bad-patch.json");
    await fs.writeFile(
      patchFile,
      JSON.stringify(
        {
          schemaVersion: 1,
          artifact: slug,
          edits: [
            {
              target: "data/findings.json",
              patch: [
                {
                  op: "replace",
                  path: "/items/byId/stable-ids/severity",
                  value: "critical"
                }
              ]
            }
          ]
        },
        null,
        2
      )
    );

    await expect(applyArtifactPatch(projectRoot, slug, patchFile)).rejects.toThrow("invalid");
    await expect(fs.readFile(findingsPath, "utf8")).resolves.toBe(before);
  });

  it("rejects targets outside the artifact root", async () => {
    const { projectRoot, slug } = await makeProject();
    const patchFile = path.join(projectRoot, "escape.json");
    await fs.writeFile(
      patchFile,
      JSON.stringify(
        {
          schemaVersion: 1,
          artifact: slug,
          edits: [
            {
              target: "../outside.json",
              patch: [{ op: "replace", path: "/value", value: true }]
            }
          ]
        },
        null,
        2
      )
    );

    await expect(applyArtifactPatch(projectRoot, slug, patchFile)).rejects.toThrow("Invalid patch file");
  });
});
