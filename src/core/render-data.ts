import { readStructuredFile, readTextFile } from "./io.js";
import { artifactRoot, resolveInside } from "./paths.js";
import { loadManifest, listArtifactSlugs } from "./validate.js";

export { listArtifactSlugs, loadManifest };

export function getRendererProjectRoot(): string {
  return process.env.DIAGRAMAESTRO_PROJECT_ROOT ?? process.cwd();
}

export async function readArtifactData(projectRoot: string, slug: string, relativePath: string): Promise<unknown> {
  const filePath = resolveInside(artifactRoot(projectRoot, slug), relativePath);
  return readStructuredFile(filePath);
}

export async function readArtifactText(projectRoot: string, slug: string, relativePath: string): Promise<string> {
  const filePath = resolveInside(artifactRoot(projectRoot, slug), relativePath);
  return readTextFile(filePath);
}
