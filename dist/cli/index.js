#!/usr/bin/env node
import { Command } from "commander";
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ensureDir, pathExists } from "../core/io.js";
import { applyArtifactPatch } from "../core/patch.js";
import { getProjectPaths, normalizeSlug } from "../core/paths.js";
import { setupProject } from "../core/project-setup.js";
import { createArtifact, initProject } from "../core/templates.js";
import { validateArtifacts } from "../core/validate.js";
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
    .action(async (slugInput, options) => {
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
    console.log(`Created ${path.relative(projectRoot, artifactPath)}`);
});
program
    .command("validate")
    .argument("[slug]", "artifact slug")
    .description("Validate one artifact or all artifacts.")
    .action(async (slugInput) => {
    const validation = await validateArtifacts(process.cwd(), slugInput);
    printValidation(validation);
    if (!validation.ok) {
        process.exitCode = 1;
    }
});
program
    .command("dev")
    .argument("<slug>", "artifact slug")
    .option("--port <port>", "dev server port", "4321")
    .description("Start the Astro dev server for an artifact.")
    .action(async (slugInput, options) => {
    const slug = normalizeSlug(slugInput);
    await assertValidBeforeRender(process.cwd(), slug);
    const code = await runAstro(["dev", "--host", "127.0.0.1", "--port", options.port], {
        projectRoot: process.cwd(),
        slug
    });
    process.exitCode = code;
});
program
    .command("build")
    .argument("<slug>", "artifact slug")
    .description("Build static HTML for an artifact into .diagramaestro/dist/<slug>.")
    .action(async (slugInput) => {
    const slug = normalizeSlug(slugInput);
    const projectRoot = process.cwd();
    await assertValidBeforeRender(projectRoot, slug);
    const paths = getProjectPaths(projectRoot);
    const privateOutDir = getPrivateAstroOutDir(paths);
    await ensureDir(paths.distDir);
    const code = await runAstro(["build"], {
        projectRoot,
        slug,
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
    .action(async (slugInput) => {
    const slug = normalizeSlug(slugInput);
    const projectRoot = process.cwd();
    const paths = getProjectPaths(projectRoot);
    const privateOutDir = getPrivateAstroOutDir(paths);
    await assertValidBeforeRender(projectRoot, slug);
    await ensureDir(paths.distDir);
    await ensureDir(paths.exportsDir);
    const code = await runAstro(["build"], {
        projectRoot,
        slug,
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
    .action(async (slugInput, patchFile, options) => {
    const result = await applyArtifactPatch(process.cwd(), slugInput, patchFile, {
        dryRun: options.dryRun
    });
    const mode = options.dryRun ? "Patch is valid for" : "Patched";
    console.log(`${mode} ${result.changedFiles.length} file(s):`);
    for (const filePath of result.changedFiles) {
        console.log(`- ${path.relative(process.cwd(), filePath)}`);
    }
});
async function assertValidBeforeRender(projectRoot, slug) {
    const validation = await validateArtifacts(projectRoot, slug);
    printValidation(validation);
    if (!validation.ok) {
        throw new Error("Artifact validation failed.");
    }
}
function printValidation(validation) {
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
async function runAstro(args, options) {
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
    if (!(await pathExists(path.join(paths.artifactsDir, options.slug)))) {
        throw new Error(`Artifact does not exist: ${options.slug}`);
    }
    const astroBin = resolvePackageBin("astro", "astro");
    const astroConfig = path.join(packageRoot, "astro.config.mjs");
    const astroConfigArg = path.relative(astroRoot, astroConfig);
    const env = {
        ...process.env,
        DIAGRAMAESTRO_PROJECT_ROOT: options.projectRoot,
        DIAGRAMAESTRO_ARTIFACTS_DIR: paths.artifactsDir,
        DIAGRAMAESTRO_SLUG: options.slug,
        DIAGRAMAESTRO_RENDERER_SRC_DIR: path.join(astroRoot, "src"),
        DIAGRAMAESTRO_OUTPUT_DIR: options.outputDir ?? getPrivateAstroOutDir(paths),
        DIAGRAMAESTRO_CACHE_DIR: path.join(paths.buildDir, "astro-cache"),
        DIAGRAMAESTRO_VITE_CACHE_DIR: path.join(paths.buildDir, "vite-cache"),
        DIAGRAMAESTRO_SINGLE_FILE: options.singleFile ? "1" : "0"
    };
    console.log(`Serving ${options.slug} from ${options.projectRoot}`);
    console.log(`Artifact URL path: /${options.slug}/`);
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [astroBin, "--root", astroRoot, "--config", astroConfigArg, ...args], {
            cwd: options.projectRoot,
            env,
            stdio: "inherit"
        });
        child.on("error", reject);
        child.on("exit", (code) => resolve(code ?? 1));
    });
}
function getPackageRoot() {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    return path.resolve(currentDir, "../..");
}
function getPrivateAstroOutDir(paths) {
    return path.join(paths.buildDir, "astro-root", "dist");
}
async function copyBuiltArtifact(privateOutDir, destination, slug) {
    const source = path.join(privateOutDir, slug);
    if (!(await pathExists(source))) {
        throw new Error(`Astro build did not produce expected artifact output: ${source}`);
    }
    await ensureDir(path.dirname(destination));
    await fs.rm(destination, { recursive: true, force: true });
    await fs.cp(source, destination, { recursive: true });
}
async function inlineBuiltHtmlAssets(outputRoot, htmlPath) {
    let html = await fs.readFile(htmlPath, "utf8");
    html = await replaceAsync(html, /<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>/g, async (_match, href) => {
        const css = await fs.readFile(resolveBuiltAsset(outputRoot, href), "utf8");
        return `<style>\n${css}\n</style>`;
    });
    html = await replaceAsync(html, /<script\s+type="module"\s+src="([^"]+)"><\/script>/g, async (_match, src) => {
        const js = await fs.readFile(resolveBuiltAsset(outputRoot, src), "utf8");
        return `<script type="module">\n${js}\n</script>`;
    });
    return html;
}
async function replaceAsync(value, pattern, replacer) {
    const matches = Array.from(value.matchAll(pattern));
    const replacements = await Promise.all(matches.map((match) => replacer(match[0], ...match.slice(1))));
    let index = 0;
    return value.replace(pattern, () => replacements[index++] ?? "");
}
function resolveBuiltAsset(outputRoot, assetUrl) {
    const [assetPath] = assetUrl.split("?");
    const normalized = assetPath.replace(/^\/+/, "");
    return path.join(outputRoot, normalized);
}
function resolvePackageBin(packageName, binName) {
    const packageJsonPath = require.resolve(`${packageName}/package.json`);
    const packageJson = require(packageJsonPath);
    const bin = typeof packageJson.bin === "string" ? packageJson.bin : packageJson.bin?.[binName];
    if (!bin) {
        throw new Error(`Could not resolve ${packageName} binary: ${binName}`);
    }
    return path.resolve(path.dirname(packageJsonPath), bin);
}
async function ensurePrivateRootSymlink(options) {
    try {
        const stats = await fs.lstat(options.target);
        if (stats.isSymbolicLink()) {
            return;
        }
        await fs.rm(options.target, { recursive: true, force: true });
    }
    catch (error) {
        if (error.code !== "ENOENT") {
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
async function copyRendererSource(astroRoot, packageRoot) {
    const source = path.join(packageRoot, "src");
    const target = path.join(astroRoot, "src");
    if (!(await pathExists(source))) {
        throw new Error(`Diagramaestro renderer source is missing at ${source}`);
    }
    await fs.rm(target, { recursive: true, force: true });
    await fs.cp(source, target, { recursive: true, dereference: true });
}
program.parseAsync().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`dia: ${message}`);
    process.exit(1);
});
//# sourceMappingURL=index.js.map