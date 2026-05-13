export interface ApplyPatchOptions {
    dryRun?: boolean;
}
export interface ApplyPatchResult {
    changedFiles: string[];
}
export declare function applyArtifactPatch(projectRoot: string, slugInput: string, patchFile: string, options?: ApplyPatchOptions): Promise<ApplyPatchResult>;
