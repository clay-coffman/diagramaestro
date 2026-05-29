import { readStructuredFile, readTextFile } from "./io.js";
import { artifactRoot, resolveInside } from "./paths.js";
import { loadManifest, listArtifactSlugs } from "./validate.js";
import { manifestSchema, type ArtifactManifest } from "./schemas.js";

export { listArtifactSlugs, loadManifest };

export function getRendererProjectRoot(): string {
  return process.env.DIAGRAMAESTRO_PROJECT_ROOT ?? process.cwd();
}

export async function readArtifactData(projectRoot: string, slug: string, relativePath: string): Promise<unknown> {
  return readArtifactDataFromRoot(artifactRoot(projectRoot, slug), relativePath);
}

export async function readArtifactText(projectRoot: string, slug: string, relativePath: string): Promise<string> {
  return readArtifactTextFromRoot(artifactRoot(projectRoot, slug), relativePath);
}

export async function loadManifestFromRoot(sourceRoot: string): Promise<ArtifactManifest> {
  return manifestSchema.parse(await readStructuredFile(resolveInside(sourceRoot, "manifest.yaml")));
}

export async function readArtifactDataFromRoot(sourceRoot: string, relativePath: string): Promise<unknown> {
  const filePath = resolveInside(sourceRoot, relativePath);
  return readStructuredFile(filePath);
}

export async function readArtifactTextFromRoot(sourceRoot: string, relativePath: string): Promise<string> {
  const filePath = resolveInside(sourceRoot, relativePath);
  return readTextFile(filePath);
}
