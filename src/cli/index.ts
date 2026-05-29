#!/usr/bin/env node
import { Command } from "commander";
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { watch, type FSWatcher } from "chokidar";
import { ensureDir, pathExists } from "../core/io.js";
import { writeArchitectureDraftFromFile, writeWorkflowDraftFromFile } from "../core/draft.js";
import { applyArtifactPatch } from "../core/patch.js";
import { getProjectPaths, normalizeSlug } from "../core/paths.js";
import { setupProject } from "../core/project-setup.js";
import { createArtifact, initProject } from "../core/templates.js";
import { validateArtifacts } from "../core/validate.js";
import {
  createArtifactSnapshot,
  listAllArtifactHistories,
  readArtifactHistory,
  snapshotValidArtifact,
  snapshotValidArtifacts,
  type ArtifactHistoryIndex,
  type SnapshotResult
} from "../core/history.js";

const require = createRequire(import.meta.url);

const program = new Command();

program
  .name("dia")
  .alias("diagramaestro")
  .description("Local artifact renderer for agent-editable structured source files.")
  .version("0.1.0");

program
  .command("init")
  .description("Initialize Diagramaestro directories, .gitignore entries, and project-local skills.")
  .action(async () => {
    const projectRoot = process.cwd();
    await initProject(projectRoot);
    const setup = await setupProject(projectRoot, path.join(getPackageRoot(), "skills/diagramaestro"));
    console.log(`Initialized Diagramaestro in ${projectRoot}`);
    if (setup.updatedFiles.length > 0) {
      console.log(`Updated ${setup.updatedFiles.join(", ")}`);
    }
    if (setup.installedSkills.length > 0) {
      console.log(`Installed skills in ${setup.installedSkills.join(", ")}`);
    }
    if (setup.removedLegacyBlocks.length > 0) {
      console.log(`Removed legacy Diagramaestro blocks from ${setup.removedLegacyBlocks.join(", ")}`);
    }
  });

program
  .command("new")
  .argument("<slug>", "artifact slug")
  .option("--template <template>", "artifact template: architecture or report", "architecture")
  .description("Create a new artifact under .diagramaestro/artifacts/<slug>.")
  .action(async (slugInput: string, options: { template: string }) => {
    const projectRoot = process.cwd();
    if (options.template !== "architecture" && options.template !== "report") {
      throw new Error(`Unknown template: ${options.template}. Use "architecture" or "report".`);
    }
    const template = options.template;
    await initProject(projectRoot);
    const artifactPath = await createArtifact(projectRoot, slugInput, {
      template
    });
    const slug = normalizeSlug(slugInput);
    const validation = await validateArtifacts(projectRoot, slug);
    printValidation(validation);
    if (!validation.ok) {
      process.exitCode = 1;
      return;
    }
    await printSnapshotResult(
      await createArtifactSnapshot(projectRoot, slug, {
        reason: "new",
        label: "Created artifact"
      })
    );
    console.log(`Created ${path.relative(projectRoot, artifactPath)}`);
  });

program
  .command("validate")
  .argument("[slug]", "artifact slug")
  .description("Validate one artifact or all artifacts.")
  .action(async (slugInput?: string) => {
    const validation = await validateArtifacts(process.cwd(), slugInput);
    printValidation(validation);
    if (!validation.ok) {
      process.exitCode = 1;
    }
  });

program
  .command("draft")
  .argument("<slug>", "artifact slug")
  .argument("<spec-file>", "compact draft spec file")
  .option("--kind <kind>", "draft kind: architecture or workflow", "architecture")
  .description("Create or update a fast draft from a compact JSON/YAML spec.")
  .action(async (slugInput: string, specFile: string, options: { kind: string }) => {
    const projectRoot = process.cwd();
    await initProject(projectRoot);
    const result =
      options.kind === "workflow"
        ? await writeWorkflowDraftFromFile(projectRoot, slugInput, specFile)
        : options.kind === "architecture"
          ? await writeArchitectureDraftFromFile(projectRoot, slugInput, specFile)
          : undefined;
    if (!result) {
      throw new Error(`Unknown draft kind: ${options.kind}. Use "architecture" or "workflow".`);
    }
    await finishDraft(projectRoot, result.slug, result.artifactRoot, specFile);
  });

program
  .command("workflow")
  .argument("<slug>", "artifact slug")
  .argument("<spec-file>", "compact workflow spec file")
  .description("Create or update a visual workflow diagram from a compact JSON/YAML spec.")
  .action(async (slugInput: string, specFile: string) => {
    const projectRoot = process.cwd();
    await initProject(projectRoot);
    const result = await writeWorkflowDraftFromFile(projectRoot, slugInput, specFile);
    await finishDraft(projectRoot, result.slug, result.artifactRoot, specFile);
  });

program
  .command("dev")
  .argument("[slug]", "artifact slug to highlight")
  .option("--port <port>", "dev server port", "4321")
  .option("--status", "print the running dev server status and exit")
  .option("--force", "start a new dev server even if one is already recorded")
  .description("Start the Astro dev server with the artifact navigation page.")
  .action(async (slugInput: string | undefined, options: { port: string; status?: boolean; force?: boolean }) => {
    const projectRoot = process.cwd();
    const slug = slugInput ? normalizeSlug(slugInput) : undefined;
    const runningServer = await getRunningDevServer(projectRoot);

    if (options.status) {
      printDevServerStatus(runningServer, slug);
      return;
    }

    if (slug) {
      await assertValidBeforeRender(projectRoot, slug);
    } else {
      printValidation(await validateArtifacts(projectRoot));
    }

    if (runningServer && !options.force) {
      printDevServerStatus(runningServer, slug);
      return;
    }

    await printSnapshotResults(await snapshotValidArtifacts(projectRoot, { reason: "dev", label: "Dev server" }));
    const watcher = startDevHistoryWatcher(projectRoot);
    try {
      const code = await runAstro(["dev", "--host", "127.0.0.1", "--port", options.port], {
        projectRoot,
        selectedSlug: slug,
        renderAll: true
      });
      process.exitCode = code;
    } finally {
      await watcher.close();
    }
  });

program
  .command("build")
  .argument("<slug>", "artifact slug")
  .description("Build static HTML for an artifact into .diagramaestro/dist/<slug>.")
  .action(async (slugInput: string) => {
    const slug = normalizeSlug(slugInput);
    const projectRoot = process.cwd();
    await assertValidBeforeRender(projectRoot, slug);
    await printSnapshotResult(
      await createArtifactSnapshot(projectRoot, slug, {
        reason: "build",
        label: "Build"
      })
    );
    const paths = getProjectPaths(projectRoot);
    const privateOutDir = getPrivateAstroOutDir(paths);
    await ensureDir(paths.distDir);
    const code = await runAstro(["build"], {
      projectRoot,
      selectedSlug: slug,
      outputDir: privateOutDir
    });
    process.exitCode = code;
    if (code === 0) {
      await copyBuiltArtifact(privateOutDir, path.join(paths.distDir, slug), slug);
      console.log(`Built ${path.relative(projectRoot, path.join(paths.distDir, slug))}`);
    }
  });

program
  .command("export")
  .argument("<slug>", "artifact slug")
  .requiredOption("--single-html", "export a single self-contained HTML file")
  .description("Build and export an artifact to .diagramaestro/exports/<slug>.html.")
  .action(async (slugInput: string) => {
    const slug = normalizeSlug(slugInput);
    const projectRoot = process.cwd();
    const paths = getProjectPaths(projectRoot);
    const privateOutDir = getPrivateAstroOutDir(paths);
    await assertValidBeforeRender(projectRoot, slug);
    await ensureDir(paths.distDir);
    await ensureDir(paths.exportsDir);
    const code = await runAstro(["build"], {
      projectRoot,
      selectedSlug: slug,
      outputDir: privateOutDir
    });
    if (code !== 0) {
      process.exitCode = code;
      return;
    }
    const builtHtml = path.join(privateOutDir, slug, "index.html");
    const exportHtml = path.join(paths.exportsDir, `${slug}.html`);
    await fs.writeFile(exportHtml, await inlineBuiltHtmlAssets(privateOutDir, builtHtml));
    console.log(`Exported ${path.relative(projectRoot, exportHtml)}`);
  });

program
  .command("patch")
  .argument("<slug>", "artifact slug")
  .argument("<patch-file>", "JSON Patch envelope file")
  .option("--dry-run", "validate patch without writing files")
  .description("Apply a patch envelope to structured JSON/YAML artifact files.")
  .action(async (slugInput: string, patchFile: string, options: { dryRun?: boolean }) => {
    const result = await applyArtifactPatch(process.cwd(), slugInput, patchFile, {
      dryRun: options.dryRun
    });
    const mode = options.dryRun ? "Patch is valid for" : "Patched";
    console.log(`${mode} ${result.changedFiles.length} file(s):`);
    for (const filePath of result.changedFiles) {
      console.log(`- ${path.relative(process.cwd(), filePath)}`);
    }
    if (!options.dryRun) {
      await printSnapshotResult(
        await createArtifactSnapshot(process.cwd(), slugInput, {
          reason: "patch",
          label: `Patch ${path.basename(patchFile)}`
        })
      );
    }
  });

program
  .command("snapshot")
  .argument("<slug>", "artifact slug")
  .option("--label <label>", "snapshot label")
  .description("Create a manual artifact source snapshot.")
  .action(async (slugInput: string, options: { label?: string }) => {
    const projectRoot = process.cwd();
    const slug = normalizeSlug(slugInput);
    await assertValidBeforeRender(projectRoot, slug);
    await printSnapshotResult(
      await createArtifactSnapshot(projectRoot, slug, {
        reason: "manual",
        label: options.label ?? "Manual snapshot",
        force: true
      })
    );
  });

program
  .command("history")
  .argument("[slug]", "artifact slug")
  .description("Print artifact snapshot history.")
  .action(async (slugInput?: string) => {
    const projectRoot = process.cwd();
    if (slugInput) {
      printArtifactHistory(await readArtifactHistory(projectRoot, normalizeSlug(slugInput)));
      return;
    }
    const histories = await listAllArtifactHistories(projectRoot);
    if (histories.length === 0) {
      console.log("No artifacts found.");
      return;
    }
    for (const history of histories) {
      printArtifactHistory(history);
    }
  });

async function assertValidBeforeRender(projectRoot: string, slug: string): Promise<void> {
  const validation = await validateArtifacts(projectRoot, slug);
  printValidation(validation);
  if (!validation.ok) {
    throw new Error("Artifact validation failed.");
  }
}

async function finishDraft(projectRoot: string, slug: string, artifactRootPath: string, specFile: string): Promise<void> {
  const validation = await validateArtifacts(projectRoot, slug);
  printValidation(validation);
  if (!validation.ok) {
    process.exitCode = 1;
    return;
  }
  await printSnapshotResult(
    await createArtifactSnapshot(projectRoot, slug, {
      reason: "draft",
      label: `Draft ${path.basename(specFile)}`
    })
  );
  console.log(`Drafted ${path.relative(projectRoot, artifactRootPath)}`);
}

function printValidation(validation: Awaited<ReturnType<typeof validateArtifacts>>): void {
  if (validation.issues.length === 0) {
    console.log("Validation OK");
    return;
  }

  for (const issue of validation.issues) {
    const prefix = issue.level.toUpperCase();
    const location = issue.file ? ` ${issue.file}` : "";
    console.log(`${prefix}${location}: ${issue.message}`);
  }

  if (validation.ok) {
    console.log("Validation OK");
  }
}

async function printSnapshotResult(result: SnapshotResult | undefined): Promise<void> {
  if (!result) {
    console.log("Snapshot skipped because artifact validation failed.");
    return;
  }
  if (result.created) {
    console.log(`Snapshot created ${result.entry.slug}@${result.entry.id}`);
  } else {
    console.log(`Snapshot unchanged ${result.entry.slug}@${result.entry.id}`);
  }
}

async function printSnapshotResults(results: SnapshotResult[]): Promise<void> {
  const created = results.filter((result) => result.created);
  if (created.length === 0) {
    console.log("Snapshots unchanged.");
    return;
  }
  for (const result of created) {
    await printSnapshotResult(result);
  }
}

function printArtifactHistory(history: ArtifactHistoryIndex): void {
  console.log(`${history.slug}: ${history.entries.length} version(s)`);
  for (const entry of [...history.entries].reverse()) {
    const label = entry.label ? ` ${entry.label}` : "";
    const changed = entry.changedFiles.length === 0 ? "no source changes" : `${entry.changedFiles.length} changed`;
    console.log(`- ${entry.id} ${entry.createdAt} ${entry.reason}${label} (${changed})`);
  }
}

interface DevServerState {
  schemaVersion: 1;
  projectRoot: string;
  pid: number;
  host: "127.0.0.1";
  port: string;
  rootUrl: string;
  selectedSlug?: string;
  startedAt: string;
}

async function getRunningDevServer(projectRoot: string): Promise<DevServerState | undefined> {
  const state = await readDevServerState(projectRoot);
  if (!state) {
    return undefined;
  }
  if (state.projectRoot !== path.resolve(projectRoot)) {
    return undefined;
  }
  if (state.pid > 0 && isProcessAlive(state.pid)) {
    return state;
  }
  if (await isUrlReachable(state.rootUrl)) {
    return state;
  }
  await clearDevServerState(projectRoot, state.pid);
  return undefined;
}

function printDevServerStatus(state: DevServerState | undefined, slug?: string): void {
  if (!state) {
    console.log("Dia dev server is not running.");
    return;
  }
  console.log(`Dia dev server is already running: ${state.rootUrl}`);
  console.log(`PID: ${state.pid}`);
  if (slug) {
    console.log(`Artifact URL: ${new URL(`/${slug}/`, state.rootUrl).toString()}`);
    console.log(`History URL: ${new URL(`/history/${slug}/`, state.rootUrl).toString()}`);
  }
}

async function readDevServerState(projectRoot: string): Promise<DevServerState | undefined> {
  const filePath = devServerStatePath(projectRoot);
  if (!(await pathExists(filePath))) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(await fs.readFile(filePath, "utf8")) as Partial<DevServerState>;
    if (
      parsed.schemaVersion !== 1 ||
      typeof parsed.projectRoot !== "string" ||
      typeof parsed.pid !== "number" ||
      parsed.host !== "127.0.0.1" ||
      typeof parsed.port !== "string" ||
      typeof parsed.rootUrl !== "string" ||
      typeof parsed.startedAt !== "string"
    ) {
      return undefined;
    }
    return parsed as DevServerState;
  } catch {
    return undefined;
  }
}

async function writeDevServerState(projectRoot: string, state: DevServerState): Promise<void> {
  const filePath = devServerStatePath(projectRoot);
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, `${JSON.stringify(state, null, 2)}\n`);
}

async function clearDevServerState(projectRoot: string, pid: number): Promise<void> {
  const filePath = devServerStatePath(projectRoot);
  const current = await readDevServerState(projectRoot);
  if (!current || current.pid === pid) {
    await fs.rm(filePath, { force: true });
  }
}

function devServerStatePath(projectRoot: string): string {
  return path.join(getProjectPaths(projectRoot).buildDir, "dev-server.json");
}

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function isUrlReachable(url: string): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 350);
  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

function startDevHistoryWatcher(projectRoot: string): FSWatcher {
  const paths = getProjectPaths(projectRoot);
  const pending = new Map<string, NodeJS.Timeout>();
  const watcher = watch(paths.artifactsDir, {
    ignoreInitial: true,
    ignored: [
      paths.historyDir,
      paths.distDir,
      paths.exportsDir,
      paths.buildDir
    ],
    awaitWriteFinish: {
      stabilityThreshold: 400,
      pollInterval: 100
    }
  });

  const schedule = (filePath: string) => {
    const slug = slugFromArtifactPath(paths.artifactsDir, filePath);
    if (!slug) {
      return;
    }
    const existing = pending.get(slug);
    if (existing) {
      clearTimeout(existing);
    }
    pending.set(
      slug,
      setTimeout(async () => {
        pending.delete(slug);
        try {
          const result = await snapshotValidArtifact(projectRoot, slug, {
            reason: "dev",
            label: "Dev change"
          });
          if (result?.created) {
            console.log(`Snapshot created ${result.entry.slug}@${result.entry.id}`);
          } else if (!result) {
            console.log(`Snapshot skipped for ${slug}; artifact is invalid.`);
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          console.log(`Snapshot skipped for ${slug}: ${message}`);
        }
      }, 700)
    );
  };

  watcher.on("add", schedule);
  watcher.on("change", schedule);
  watcher.on("unlink", schedule);
  watcher.on("error", (error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.log(`History watcher error: ${message}`);
  });

  return watcher;
}

function slugFromArtifactPath(artifactsDir: string, filePath: string): string | undefined {
  const relative = path.relative(artifactsDir, filePath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return undefined;
  }
  const [slug] = relative.split(path.sep);
  if (!slug) {
    return undefined;
  }
  try {
    return normalizeSlug(slug);
  } catch {
    return undefined;
  }
}

interface AstroRunOptions {
  projectRoot: string;
  selectedSlug?: string;
  renderAll?: boolean;
  outputDir?: string;
  singleFile?: boolean;
  port?: string;
}

async function runAstro(args: string[], options: AstroRunOptions): Promise<number> {
  const packageRoot = getPackageRoot();
  const paths = getProjectPaths(options.projectRoot);
  const astroRoot = path.join(paths.buildDir, "astro-root");
  await ensureDir(astroRoot);
  await ensurePrivateRootSymlink({
    source: path.join(packageRoot, "node_modules"),
    target: path.join(astroRoot, "node_modules"),
    missingMessage: `Diagramaestro dependencies are not installed at ${path.join(packageRoot, "node_modules")}`
  });
  await copyRendererSource(astroRoot, packageRoot);

  if (!options.renderAll && !options.selectedSlug) {
    throw new Error("A selected artifact slug is required for this render mode.");
  }

  if (options.selectedSlug && !(await pathExists(path.join(paths.artifactsDir, options.selectedSlug)))) {
    throw new Error(`Artifact does not exist: ${options.selectedSlug}`);
  }

  const astroBin = resolvePackageBin("astro", "astro");
  const astroConfig = path.join(packageRoot, "astro.config.mjs");
  const astroConfigArg = path.relative(astroRoot, astroConfig);
  const env = {
    ...process.env,
    DIAGRAMAESTRO_PROJECT_ROOT: options.projectRoot,
    DIAGRAMAESTRO_ARTIFACTS_DIR: paths.artifactsDir,
    DIAGRAMAESTRO_SLUG: options.renderAll ? "" : options.selectedSlug ?? "",
    DIAGRAMAESTRO_SELECTED_SLUG: options.selectedSlug ?? "",
    DIAGRAMAESTRO_RENDERER_SRC_DIR: path.join(astroRoot, "src"),
    DIAGRAMAESTRO_OUTPUT_DIR: options.outputDir ?? getPrivateAstroOutDir(paths),
    DIAGRAMAESTRO_CACHE_DIR: path.join(paths.buildDir, "astro-cache"),
    DIAGRAMAESTRO_VITE_CACHE_DIR: path.join(paths.buildDir, "vite-cache"),
    DIAGRAMAESTRO_SINGLE_FILE: options.singleFile ? "1" : "0"
  };

  console.log(`Serving Dia artifacts from ${options.projectRoot}`);
  console.log("Navigation URL path: /");
  if (options.selectedSlug) {
    console.log(`Selected artifact URL path: /${options.selectedSlug}/`);
  }

  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [astroBin, "--root", astroRoot, "--config", astroConfigArg, ...args], {
      cwd: options.projectRoot,
      env,
      stdio: "inherit"
    });

    if (args[0] === "dev") {
      const portFlagIndex = args.indexOf("--port");
      const port = portFlagIndex === -1 ? "4321" : args[portFlagIndex + 1] ?? "4321";
      void writeDevServerState(options.projectRoot, {
        schemaVersion: 1,
        projectRoot: path.resolve(options.projectRoot),
        pid: child.pid ?? 0,
        host: "127.0.0.1",
        port,
        rootUrl: `http://127.0.0.1:${port}/`,
        selectedSlug: options.selectedSlug,
        startedAt: new Date().toISOString()
      });
      child.on("exit", () => {
        if (child.pid) {
          void clearDevServerState(options.projectRoot, child.pid);
        }
      });
    }

    child.on("error", reject);
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

function getPackageRoot(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(currentDir, "../..");
}

function getPrivateAstroOutDir(paths: ReturnType<typeof getProjectPaths>): string {
  return path.join(paths.buildDir, "astro-root", "dist");
}

async function copyBuiltArtifact(privateOutDir: string, destination: string, slug: string): Promise<void> {
  const source = path.join(privateOutDir, slug);
  if (!(await pathExists(source))) {
    throw new Error(`Astro build did not produce expected artifact output: ${source}`);
  }
  await ensureDir(path.dirname(destination));
  await fs.rm(destination, { recursive: true, force: true });
  await fs.cp(source, destination, { recursive: true });
}

async function inlineBuiltHtmlAssets(outputRoot: string, htmlPath: string): Promise<string> {
  let html = await fs.readFile(htmlPath, "utf8");
  html = await replaceAsync(
    html,
    /<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>/g,
    async (_match, href: string) => {
      const css = await fs.readFile(resolveBuiltAsset(outputRoot, href), "utf8");
      return `<style>\n${css}\n</style>`;
    }
  );
  html = await replaceAsync(
    html,
    /<script\s+type="module"\s+src="([^"]+)"><\/script>/g,
    async (_match, src: string) => {
      const js = await fs.readFile(resolveBuiltAsset(outputRoot, src), "utf8");
      return `<script type="module">\n${js}\n</script>`;
    }
  );
  return html;
}

async function replaceAsync(
  value: string,
  pattern: RegExp,
  replacer: (match: string, ...groups: string[]) => Promise<string>
): Promise<string> {
  const matches = Array.from(value.matchAll(pattern));
  const replacements = await Promise.all(matches.map((match) => replacer(match[0], ...match.slice(1))));
  let index = 0;
  return value.replace(pattern, () => replacements[index++] ?? "");
}

function resolveBuiltAsset(outputRoot: string, assetUrl: string): string {
  const [assetPath] = assetUrl.split("?");
  const normalized = assetPath.replace(/^\/+/, "");
  return path.join(outputRoot, normalized);
}

function resolvePackageBin(packageName: string, binName: string): string {
  const packageJsonPath = require.resolve(`${packageName}/package.json`);
  const packageJson = require(packageJsonPath) as { bin?: string | Record<string, string> };
  const bin = typeof packageJson.bin === "string" ? packageJson.bin : packageJson.bin?.[binName];
  if (!bin) {
    throw new Error(`Could not resolve ${packageName} binary: ${binName}`);
  }
  return path.resolve(path.dirname(packageJsonPath), bin);
}

async function ensurePrivateRootSymlink(options: {
  source: string;
  target: string;
  missingMessage: string;
}): Promise<void> {
  try {
    const stats = await fs.lstat(options.target);
    if (stats.isSymbolicLink()) {
      return;
    }
    await fs.rm(options.target, { recursive: true, force: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }

  if (!(await pathExists(options.source))) {
    throw new Error(options.missingMessage);
  }
  if (await pathExists(options.target)) {
    return;
  }
  await fs.symlink(options.source, options.target, "dir");
}

async function copyRendererSource(astroRoot: string, packageRoot: string): Promise<void> {
  const source = path.join(packageRoot, "src");
  const target = path.join(astroRoot, "src");
  if (!(await pathExists(source))) {
    throw new Error(`Diagramaestro renderer source is missing at ${source}`);
  }
  await fs.rm(target, { recursive: true, force: true });
  await fs.cp(source, target, { recursive: true, dereference: true });
}

program.parseAsync().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`dia: ${message}`);
  process.exit(1);
});
