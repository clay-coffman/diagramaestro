import { readStructuredFile, readTextFile } from "./io.js";
import { artifactRoot, resolveInside } from "./paths.js";
import { loadManifest, listArtifactSlugs } from "./validate.js";
import { manifestSchema } from "./schemas.js";
export { listArtifactSlugs, loadManifest };
export function getRendererProjectRoot() {
    return process.env.DIAGRAMAESTRO_PROJECT_ROOT ?? process.cwd();
}
export async function readArtifactData(projectRoot, slug, relativePath) {
    return readArtifactDataFromRoot(artifactRoot(projectRoot, slug), relativePath);
}
export async function readArtifactText(projectRoot, slug, relativePath) {
    return readArtifactTextFromRoot(artifactRoot(projectRoot, slug), relativePath);
}
export async function loadManifestFromRoot(sourceRoot) {
    return manifestSchema.parse(await readStructuredFile(resolveInside(sourceRoot, "manifest.yaml")));
}
export async function readArtifactDataFromRoot(sourceRoot, relativePath) {
    const filePath = resolveInside(sourceRoot, relativePath);
    return readStructuredFile(filePath);
}
export async function readArtifactTextFromRoot(sourceRoot, relativePath) {
    const filePath = resolveInside(sourceRoot, relativePath);
    return readTextFile(filePath);
}
//# sourceMappingURL=render-data.js.map