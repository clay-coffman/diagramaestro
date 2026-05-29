export interface DraftWriteResult {
    slug: string;
    artifactRoot: string;
}
export declare function writeArchitectureDraftFromFile(projectRoot: string, slugInput: string, specFile: string): Promise<DraftWriteResult>;
export declare function writeArchitectureDraft(projectRoot: string, slugInput: string, input: unknown): Promise<DraftWriteResult>;
export declare function writeWorkflowDraftFromFile(projectRoot: string, slugInput: string, specFile: string): Promise<DraftWriteResult>;
export declare function writeWorkflowDraft(projectRoot: string, slugInput: string, input: unknown): Promise<DraftWriteResult>;
