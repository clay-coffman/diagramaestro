import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildArchitectureMapBundle } from "../src/core/architecture-map.js";
import { architectureMapDataSchema } from "../src/core/schemas.js";
import { validateArtifacts } from "../src/core/validate.js";
import { makeProject } from "./helpers.js";

describe("architecture_map", () => {
  it("validates the generated architecture starter", async () => {
    const { projectRoot, slug } = await makeProject();

    const result = await validateArtifacts(projectRoot, slug);

    expect(result.ok).toBe(true);
  });

  it("rejects edges that point at missing nodes", async () => {
    const { projectRoot, artifactRoot, slug } = await makeProject();
    const mapPath = path.join(artifactRoot, "data/architecture-map.json");
    const map = JSON.parse(await fs.readFile(mapPath, "utf8"));
    map.edges.byId["entry-collector"].to = "missing-node";
    await fs.writeFile(mapPath, `${JSON.stringify(map, null, 2)}\n`);

    const result = await validateArtifacts(projectRoot, slug);

    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.message.includes("references missing node"))).toBe(true);
  });

  it("compiles semantic map data into a Sprotty graph", async () => {
    const { artifactRoot } = await makeProject();
    const mapPath = path.join(artifactRoot, "data/architecture-map.json");
    const map = architectureMapDataSchema.parse(JSON.parse(await fs.readFile(mapPath, "utf8")));

    const bundle = await buildArchitectureMapBundle(map);

    expect(bundle.sprottyModel.type).toBe("graph");
    expect(bundle.sprottyModel.children?.some((child) => child.type === "node:dia")).toBe(true);
    expect(bundle.sprottyModel.children?.some((child) => child.type === "edge:dia")).toBe(true);
    expect(bundle.sprottyModel.children?.find((child) => child.id === "validation-gate")).toMatchObject({
      type: "node:dia"
    });
  });
});
