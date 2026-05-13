import { loadManifest, listArtifactSlugs } from "./validate.js";
export { listArtifactSlugs, loadManifest };
export declare function getRendererProjectRoot(): string;
export declare function readArtifactData(projectRoot: string, slug: string, relativePath: string): Promise<unknown>;
export declare function readArtifactText(projectRoot: string, slug: string, relativePath: string): Promise<string>;
