export interface ProjectSetupResult {
    updatedFiles: string[];
    installedSkills: string[];
    removedLegacyBlocks: string[];
}
export declare function setupProject(projectRoot: string, skillSourceDir: string): Promise<ProjectSetupResult>;
