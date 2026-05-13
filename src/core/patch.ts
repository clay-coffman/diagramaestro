import fs from "node:fs/promises";
import path from "node:path";
import jsonPatch, { type Operation } from "fast-json-patch";
import { ZodError } from "zod";
import { readStructuredFile, stringifyStructuredFile } from "./io.js";
import { artifactRoot, isStructuredPath, normalizeSlug, resolveInside } from "./paths.js";
import { patchEnvelopeSchema } from "./schemas.js";
import { formatZodError, validateArtifacts, type StructuredOverrides } from "./validate.js";

export interface ApplyPatchOptions {
  dryRun?: boolean;
}

export interface ApplyPatchResult {
  changedFiles: string[];
}

export async function applyArtifactPatch(
  projectRoot: string,
  slugInput: string,
  patchFile: string,
  options: ApplyPatchOptions = {}
): Promise<ApplyPatchResult> {
  const slug = normalizeSlug(slugInput);
  const root = artifactRoot(projectRoot, slug);
  const patchText = await fs.readFile(path.resolve(patchFile), "utf8");
  let envelope;

  try {
    envelope = patchEnvelopeSchema.parse(JSON.parse(patchText));
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error(`Invalid patch file: ${formatZodError(error)}`);
    }
    throw error;
  }

  if (envelope.artifact && envelope.artifact !== slug) {
    throw new Error(`Patch artifact '${envelope.artifact}' does not match target '${slug}'.`);
  }

  const overrides: StructuredOverrides = new Map();
  const rendered = new Map<string, string>();

  for (const edit of envelope.edits) {
    if (!isStructuredPath(edit.target)) {
      throw new Error(`Patch target must be JSON or YAML: ${edit.target}`);
    }

    const targetPath = resolveInside(root, edit.target);
    await assertExistingInside(root, targetPath, edit.target);

    const current = overrides.has(targetPath) ? overrides.get(targetPath) : await readStructuredFile(targetPath);
    const next = jsonPatch.applyPatch(structuredClone(current), edit.patch as Operation[], true, false).newDocument;

    overrides.set(targetPath, next);
    rendered.set(targetPath, stringifyStructuredFile(targetPath, next));
  }

  const validation = await validateArtifacts(projectRoot, slug, overrides);
  const errors = validation.issues.filter((issue) => issue.level === "error");
  if (errors.length > 0) {
    throw new Error(
      `Patch would leave artifact invalid:\n${errors.map((issue) => `- ${issue.file ?? slug}: ${issue.message}`).join("\n")}`
    );
  }

  if (!options.dryRun) {
    for (const [filePath, text] of rendered.entries()) {
      await fs.writeFile(filePath, text);
    }
  }

  return {
    changedFiles: [...rendered.keys()].sort()
  };
}

async function assertExistingInside(root: string, targetPath: string, label: string): Promise<void> {
  const [rootReal, fileReal] = await Promise.all([fs.realpath(root), fs.realpath(targetPath)]);
  const relative = path.relative(rootReal, fileReal);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Patch target escapes artifact root: ${label}`);
  }
}
