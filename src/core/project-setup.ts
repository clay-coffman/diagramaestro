import fs from "node:fs/promises";
import path from "node:path";
import {
  GITIGNORE_MARKER_END,
  GITIGNORE_MARKER_START,
  MARKER_END,
  MARKER_START
} from "./constants.js";
import { ensureDir, pathExists } from "./io.js";

const gitignoreInstructions = `.diagramaestro/dist/
.diagramaestro/exports/
.diagramaestro/.build/`;

export interface ProjectSetupResult {
  updatedFiles: string[];
  installedSkills: string[];
  removedLegacyBlocks: string[];
}

export async function setupProject(projectRoot: string, skillSourceDir: string): Promise<ProjectSetupResult> {
  const updatedFiles: string[] = [];
  const installedSkills: string[] = [];
  const removedLegacyBlocks: string[] = [];

  const didChangeGitignore = await upsertGitignore(projectRoot);
  if (didChangeGitignore) {
    updatedFiles.push(".gitignore");
  }

  installedSkills.push(...(await installProjectSkill(projectRoot, skillSourceDir)));
  removedLegacyBlocks.push(...(await removeLegacyAgentDocBlocks(projectRoot)));

  return {
    updatedFiles,
    installedSkills,
    removedLegacyBlocks
  };
}

async function upsertGitignore(projectRoot: string): Promise<boolean> {
  return upsertMarkedBlock(
    path.join(projectRoot, ".gitignore"),
    GITIGNORE_MARKER_START,
    GITIGNORE_MARKER_END,
    gitignoreInstructions
  );
}

async function installProjectSkill(projectRoot: string, skillSourceDir: string): Promise<string[]> {
  if (!(await pathExists(skillSourceDir))) {
    throw new Error(`Diagramaestro skill source is missing: ${skillSourceDir}`);
  }

  const destinations = [
    path.join(projectRoot, ".agents/skills/diagramaestro"),
    path.join(projectRoot, ".claude/skills/diagramaestro")
  ];
  const installed: string[] = [];

  for (const destination of destinations) {
    await ensureDir(path.dirname(destination));
    await fs.cp(skillSourceDir, destination, { recursive: true, force: true });
    installed.push(path.relative(projectRoot, destination));
  }

  return installed;
}

async function removeLegacyAgentDocBlocks(projectRoot: string): Promise<string[]> {
  const changed: string[] = [];
  for (const fileName of ["AGENTS.md", "CLAUDE.md"]) {
    const filePath = path.join(projectRoot, fileName);
    const didChange = await removeMarkedBlock(filePath, MARKER_START, MARKER_END);
    if (didChange) {
      changed.push(fileName);
    }
  }
  return changed;
}

async function upsertMarkedBlock(
  filePath: string,
  startMarker: string,
  endMarker: string,
  body: string
): Promise<boolean> {
  let current = "";
  try {
    current = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }

  const block = `${startMarker}\n${body.trim()}\n${endMarker}`;
  const startIndex = current.indexOf(startMarker);
  const endIndex = current.indexOf(endMarker);
  let next: string;

  if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
    const before = current.slice(0, startIndex).trimEnd();
    const after = current.slice(endIndex + endMarker.length).trimStart();
    next = [before, block, after].filter(Boolean).join("\n\n");
  } else if (current.trim().length === 0) {
    next = block;
  } else {
    next = `${current.trimEnd()}\n\n${block}`;
  }

  next = `${next.trimEnd()}\n`;
  if (next === current) {
    return false;
  }
  await fs.writeFile(filePath, next);
  return true;
}

async function removeMarkedBlock(filePath: string, startMarker: string, endMarker: string): Promise<boolean> {
  let current: string;
  try {
    current = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false;
    }
    throw error;
  }

  const startIndex = current.indexOf(startMarker);
  const endIndex = current.indexOf(endMarker);
  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    return false;
  }

  const before = current.slice(0, startIndex).trimEnd();
  const after = current.slice(endIndex + endMarker.length).trimStart();
  const next = [before, after].filter(Boolean).join("\n\n");

  if (next.length === 0) {
    await fs.unlink(filePath);
  } else {
    await fs.writeFile(filePath, `${next.trimEnd()}\n`);
  }
  return true;
}
