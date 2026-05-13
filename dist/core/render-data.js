import { readStructuredFile, readTextFile } from "./io.js";
import { artifactRoot, resolveInside } from "./paths.js";
import { loadManifest, listArtifactSlugs } from "./validate.js";
export { listArtifactSlugs, loadManifest };
export function getRendererProjectRoot() {
    return process.env.DIAGRAMAESTRO_PROJECT_ROOT ?? process.cwd();
}
export async function readArtifactData(projectRoot, slug, relativePath) {
    const filePath = resolveInside(artifactRoot(projectRoot, slug), relativePath);
    return readStructuredFile(filePath);
}
export async function readArtifactText(projectRoot, slug, relativePath) {
    const filePath = resolveInside(artifactRoot(projectRoot, slug), relativePath);
    return readTextFile(filePath);
}
//# sourceMappingURL=render-data.js.map