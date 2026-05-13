export type ArtifactTemplate = "architecture" | "report";
export declare function initProject(projectRoot: string): Promise<void>;
export declare function createArtifact(projectRoot: string, slugInput: string, options?: {
    template?: ArtifactTemplate;
}): Promise<string>;
export declare function artifactSourceRoot(projectRoot: string): string;
