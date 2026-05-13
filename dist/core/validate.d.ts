import { ZodError } from "zod";
import { type ArtifactManifest } from "./schemas.js";
export type ValidationIssueLevel = "error" | "warning";
export interface ValidationIssue {
    level: ValidationIssueLevel;
    file?: string;
    message: string;
}
export interface ValidationResult {
    ok: boolean;
    issues: ValidationIssue[];
}
export type StructuredOverrides = Map<string, unknown>;
export declare function formatZodError(error: ZodError): string;
export declare function listArtifactSlugs(projectRoot: string): Promise<string[]>;
export declare function readStructuredWithOverrides(filePath: string, overrides?: StructuredOverrides): Promise<unknown>;
export declare function loadManifest(projectRoot: string, slug: string, overrides?: StructuredOverrides): Promise<ArtifactManifest>;
export declare function validateArtifacts(projectRoot: string, slug?: string, overrides?: StructuredOverrides): Promise<ValidationResult>;
