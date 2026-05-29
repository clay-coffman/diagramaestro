import path from "node:path";
import { ARTIFACTS_DIR, BUILD_DIR, DIST_DIR, EXPORTS_DIR, HISTORY_DIR } from "./constants.js";
import { slugSchema } from "./schemas.js";
export function getProjectPaths(projectRoot) {
    const root = path.resolve(projectRoot);
    return {
        projectRoot: root,
        diagramaestroDir: path.join(root, ".diagramaestro"),
        artifactsDir: path.join(root, ARTIFACTS_DIR),
        distDir: path.join(root, DIST_DIR),
        exportsDir: path.join(root, EXPORTS_DIR),
        buildDir: path.join(root, BUILD_DIR),
        historyDir: path.join(root, HISTORY_DIR)
    };
}
export function normalizeSlug(slug) {
    return slugSchema.parse(slug);
}
export function artifactRoot(projectRoot, slug) {
    return path.join(getProjectPaths(projectRoot).artifactsDir, normalizeSlug(slug));
}
export function resolveInside(root, relativePath) {
    if (path.isAbsolute(relativePath)) {
        throw new Error(`Path must be relative: ${relativePath}`);
    }
    const normalizedParts = relativePath.split(/[\\/]/);
    if (normalizedParts.includes("..")) {
        throw new Error(`Path cannot contain '..': ${relativePath}`);
    }
    const resolvedRoot = path.resolve(root);
    const resolved = path.resolve(resolvedRoot, relativePath);
    const relative = path.relative(resolvedRoot, resolved);
    if (relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative))) {
        return resolved;
    }
    throw new Error(`Path escapes artifact root: ${relativePath}`);
}
export function isStructuredPath(filePath) {
    return /\.(json|ya?ml)$/i.test(filePath);
}
//# sourceMappingURL=paths.js.map