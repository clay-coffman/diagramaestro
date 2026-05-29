import { loadManifest, listArtifactSlugs } from "./validate.js";
import { type ArtifactManifest } from "./schemas.js";
export { listArtifactSlugs, loadManifest };
export declare function getRendererProjectRoot(): string;
export declare function readArtifactData(projectRoot: string, slug: string, relativePath: string): Promise<unknown>;
export declare function readArtifactText(projectRoot: string, slug: string, relativePath: string): Promise<string>;
export declare function loadManifestFromRoot(sourceRoot: string): Promise<ArtifactManifest>;
export declare function readArtifactDataFromRoot(sourceRoot: string, relativePath: string): Promise<unknown>;
export declare function readArtifactTextFromRoot(sourceRoot: string, relativePath: string): Promise<string>;
