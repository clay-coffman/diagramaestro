import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createArtifact, initProject } from "../src/core/templates.js";

export async function makeProject(slug = "sample-artifact"): Promise<{
  projectRoot: string;
  artifactRoot: string;
  slug: string;
}> {
  const projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), "diagramaestro-test-"));
  await initProject(projectRoot);
  const artifactRoot = await createArtifact(projectRoot, slug);
  return { projectRoot, artifactRoot, slug };
}
