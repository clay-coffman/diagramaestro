export interface ProjectPaths {
    projectRoot: string;
    diagramaestroDir: string;
    artifactsDir: string;
    distDir: string;
    exportsDir: string;
    buildDir: string;
    historyDir: string;
}
export declare function getProjectPaths(projectRoot: string): ProjectPaths;
export declare function normalizeSlug(slug: string): string;
export declare function artifactRoot(projectRoot: string, slug: string): string;
export declare function resolveInside(root: string, relativePath: string): string;
export declare function isStructuredPath(filePath: string): boolean;
