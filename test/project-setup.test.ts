import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MARKER_END, MARKER_START } from "../src/core/constants.js";
import { setupProject } from "../src/core/project-setup.js";

async function makeProject(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), "diagramaestro-setup-test-"));
}

async function makeSkillSource(projectRoot: string): Promise<string> {
  const source = path.join(projectRoot, "skill-source");
  await fs.mkdir(path.join(source, "agents"), { recursive: true });
  await fs.writeFile(
    path.join(source, "SKILL.md"),
    "---\nname: diagramaestro\ndescription: Test skill\n---\n\n# Diagramaestro\n"
  );
  await fs.writeFile(path.join(source, "agents/openai.yaml"), "interface:\n  display_name: Diagramaestro\n");
  return source;
}

describe("setupProject", () => {
  it("updates only gitignore and project-local skill folders on a clean project", async () => {
    const projectRoot = await makeProject();
    const skillSource = await makeSkillSource(projectRoot);

    const result = await setupProject(projectRoot, skillSource);

    await expect(fs.readFile(path.join(projectRoot, ".gitignore"), "utf8")).resolves.toContain(
      ".diagramaestro/.build/"
    );
    await expect(fs.readFile(path.join(projectRoot, ".agents/skills/diagramaestro/SKILL.md"), "utf8")).resolves.toContain(
      "name: diagramaestro"
    );
    await expect(fs.readFile(path.join(projectRoot, ".claude/skills/diagramaestro/SKILL.md"), "utf8")).resolves.toContain(
      "name: diagramaestro"
    );
    await expect(fs.stat(path.join(projectRoot, "AGENTS.md"))).rejects.toMatchObject({ code: "ENOENT" });
    await expect(fs.stat(path.join(projectRoot, "CLAUDE.md"))).rejects.toMatchObject({ code: "ENOENT" });
    expect(result.updatedFiles).toEqual([".gitignore"]);
    expect(result.installedSkills).toEqual([
      ".agents/skills/diagramaestro",
      ".claude/skills/diagramaestro"
    ]);
  });

  it("does not fail when .codex exists as a file", async () => {
    const projectRoot = await makeProject();
    const skillSource = await makeSkillSource(projectRoot);
    await fs.writeFile(path.join(projectRoot, ".codex"), "");

    const result = await setupProject(projectRoot, skillSource);

    await expect(fs.readFile(path.join(projectRoot, ".agents/skills/diagramaestro/SKILL.md"), "utf8")).resolves.toContain(
      "name: diagramaestro"
    );
    await expect(fs.readFile(path.join(projectRoot, ".codex"), "utf8")).resolves.toBe("");
    expect(result.installedSkills).toContain(".agents/skills/diagramaestro");
  });

  it("removes legacy Diagramaestro marker blocks from agent docs without touching other content", async () => {
    const projectRoot = await makeProject();
    const skillSource = await makeSkillSource(projectRoot);
    await fs.writeFile(
      path.join(projectRoot, "AGENTS.md"),
      `# Existing\n\n${MARKER_START}\nlegacy\n${MARKER_END}\n\nKeep this.\n`
    );
    await fs.writeFile(path.join(projectRoot, "CLAUDE.md"), `${MARKER_START}\nlegacy\n${MARKER_END}\n`);

    const result = await setupProject(projectRoot, skillSource);

    await expect(fs.readFile(path.join(projectRoot, "AGENTS.md"), "utf8")).resolves.toBe(
      "# Existing\n\nKeep this.\n"
    );
    await expect(fs.stat(path.join(projectRoot, "CLAUDE.md"))).rejects.toMatchObject({ code: "ENOENT" });
    expect(result.removedLegacyBlocks).toEqual(["AGENTS.md", "CLAUDE.md"]);
  });

  it("is idempotent for gitignore marker blocks", async () => {
    const projectRoot = await makeProject();
    const skillSource = await makeSkillSource(projectRoot);

    await setupProject(projectRoot, skillSource);
    await setupProject(projectRoot, skillSource);

    const gitignore = await fs.readFile(path.join(projectRoot, ".gitignore"), "utf8");
    expect(gitignore.match(/BEGIN DIAGRAMAESTRO/g)).toHaveLength(1);
  });
});
