export interface SnapshotFileRecord {
    sha256: string;
    size: number;
}
export interface ArtifactHistoryEntry {
    id: string;
    slug: string;
    title: string;
    description?: string;
    createdAt: string;
    reason: "new" | "draft" | "patch" | "build" | "dev" | "manual";
    label?: string;
    sourceHash: string;
    sourceFiles: Record<string, SnapshotFileRecord>;
    changedFiles: string[];
}
export interface ArtifactHistoryIndex {
    schemaVersion: 1;
    slug: string;
    entries: ArtifactHistoryEntry[];
}
export interface SnapshotResult {
    created: boolean;
    entry: ArtifactHistoryEntry;
}
export interface SnapshotOptions {
    reason: ArtifactHistoryEntry["reason"];
    label?: string;
    force?: boolean;
}
export declare function createArtifactSnapshot(projectRoot: string, slugInput: string, options: SnapshotOptions): Promise<SnapshotResult>;
export declare function snapshotValidArtifact(projectRoot: string, slugInput: string, options: SnapshotOptions): Promise<SnapshotResult | undefined>;
export declare function snapshotValidArtifacts(projectRoot: string, options: SnapshotOptions): Promise<SnapshotResult[]>;
export declare function readArtifactHistory(projectRoot: string, slugInput: string): Promise<ArtifactHistoryIndex>;
export declare function listAllArtifactHistories(projectRoot: string): Promise<ArtifactHistoryIndex[]>;
export declare function historyVersionSourceRoot(projectRoot: string, slugInput: string, versionId: string): string;
export declare function historyVersionManifestPath(projectRoot: string, slugInput: string, versionId: string): string;
