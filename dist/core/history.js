import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { MANIFEST_FILE } from "./constants.js";
import { ensureDir, pathExists } from "./io.js";
import { artifactRoot, getProjectPaths, normalizeSlug, resolveInside } from "./paths.js";
import { loadManifest, listArtifactSlugs, validateArtifacts } from "./validate.js";
const HISTORY_FILE = "history.json";
const VERSION_SOURCE_DIR = "source";
export async function createArtifactSnapshot(projectRoot, slugInput, options) {
    const slug = normalizeSlug(slugInput);
    const root = artifactRoot(projectRoot, slug);
    const manifest = await loadManifest(projectRoot, slug);
    const sourceFiles = await collectSourceFileRecords(root);
    const sourceHash = hashSourceFiles(sourceFiles);
    const history = await readArtifactHistory(projectRoot, slug);
    const latest = history.entries.at(-1);
    if (!options.force && latest?.sourceHash === sourceHash) {
        return {
            created: false,
            entry: latest
        };
    }
    const createdAt = new Date().toISOString();
    const id = uniqueSnapshotId(`${formatSnapshotTimestamp(createdAt)}-${sourceHash.slice(0, 8)}`, history);
    const changedFiles = latest ? diffSourceFiles(latest.sourceFiles, sourceFiles) : Object.keys(sourceFiles);
    const entry = {
        id,
        slug,
        title: manifest.title,
        description: manifest.description,
        createdAt,
        reason: options.reason,
        label: options.label,
        sourceHash,
        sourceFiles,
        changedFiles
    };
    await copySnapshotSource(root, historyVersionSourceRoot(projectRoot, slug, id), Object.keys(sourceFiles));
    history.entries.push(entry);
    await writeArtifactHistory(projectRoot, history);
    return {
        created: true,
        entry
    };
}
export async function snapshotValidArtifact(projectRoot, slugInput, options) {
    const slug = normalizeSlug(slugInput);
    const validation = await validateArtifacts(projectRoot, slug);
    if (!validation.ok) {
        return undefined;
    }
    return createArtifactSnapshot(projectRoot, slug, options);
}
export async function snapshotValidArtifacts(projectRoot, options) {
    const slugs = await listArtifactSlugs(projectRoot);
    const results = [];
    for (const slug of slugs) {
        const result = await snapshotValidArtifact(projectRoot, slug, options);
        if (result) {
            results.push(result);
        }
    }
    return results;
}
export async function readArtifactHistory(projectRoot, slugInput) {
    const slug = normalizeSlug(slugInput);
    const filePath = historyIndexPath(projectRoot, slug);
    if (!(await pathExists(filePath))) {
        return {
            schemaVersion: 1,
            slug,
            entries: []
        };
    }
    const parsed = JSON.parse(await fs.readFile(filePath, "utf8"));
    return {
        schemaVersion: 1,
        slug,
        entries: parsed.entries ?? []
    };
}
export async function listAllArtifactHistories(projectRoot) {
    const slugs = await listArtifactSlugs(projectRoot);
    const histories = [];
    for (const slug of slugs) {
        histories.push(await readArtifactHistory(projectRoot, slug));
    }
    return histories;
}
export function historyVersionSourceRoot(projectRoot, slugInput, versionId) {
    const slug = normalizeSlug(slugInput);
    const paths = getProjectPaths(projectRoot);
    return path.join(paths.historyDir, slug, "versions", versionId, VERSION_SOURCE_DIR);
}
export function historyVersionManifestPath(projectRoot, slugInput, versionId) {
    return path.join(historyVersionSourceRoot(projectRoot, slugInput, versionId), MANIFEST_FILE);
}
function historyIndexPath(projectRoot, slug) {
    return path.join(getProjectPaths(projectRoot).historyDir, slug, HISTORY_FILE);
}
async function writeArtifactHistory(projectRoot, history) {
    const filePath = historyIndexPath(projectRoot, history.slug);
    await ensureDir(path.dirname(filePath));
    await fs.writeFile(filePath, `${JSON.stringify(history, null, 2)}\n`);
}
async function collectSourceFileRecords(root) {
    const files = await listFiles(root);
    const records = {};
    for (const relativePath of files) {
        const filePath = resolveInside(root, relativePath);
        const bytes = await fs.readFile(filePath);
        records[relativePath] = {
            sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
            size: bytes.byteLength
        };
    }
    return records;
}
async function listFiles(root, relativeDir = "") {
    const dir = path.join(root, relativeDir);
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
        const relativePath = path.join(relativeDir, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await listFiles(root, relativePath)));
        }
        else if (entry.isFile()) {
            files.push(relativePath.split(path.sep).join("/"));
        }
    }
    return files.sort();
}
function hashSourceFiles(sourceFiles) {
    const hash = crypto.createHash("sha256");
    for (const filePath of Object.keys(sourceFiles).sort()) {
        const record = sourceFiles[filePath];
        hash.update(filePath);
        hash.update("\0");
        hash.update(record.sha256);
        hash.update("\0");
        hash.update(String(record.size));
        hash.update("\0");
    }
    return hash.digest("hex");
}
function diffSourceFiles(previous, next) {
    const changed = new Set();
    for (const filePath of Object.keys(previous)) {
        if (!next[filePath] || next[filePath].sha256 !== previous[filePath].sha256) {
            changed.add(filePath);
        }
    }
    for (const filePath of Object.keys(next)) {
        if (!previous[filePath]) {
            changed.add(filePath);
        }
    }
    return Array.from(changed).sort();
}
async function copySnapshotSource(root, destination, filePaths) {
    await fs.rm(destination, { recursive: true, force: true });
    for (const relativePath of filePaths) {
        const source = resolveInside(root, relativePath);
        const target = resolveInside(destination, relativePath);
        await ensureDir(path.dirname(target));
        await fs.copyFile(source, target);
    }
}
function formatSnapshotTimestamp(value) {
    return value.replace(/:/g, "-").replace(/\.\d{3}/, "");
}
function uniqueSnapshotId(baseId, history) {
    const existing = new Set(history.entries.map((entry) => entry.id));
    if (!existing.has(baseId)) {
        return baseId;
    }
    let index = 2;
    while (existing.has(`${baseId}-${index}`)) {
        index += 1;
    }
    return `${baseId}-${index}`;
}
//# sourceMappingURL=history.js.map