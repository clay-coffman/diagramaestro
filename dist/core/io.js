import fs from "node:fs/promises";
import path from "node:path";
import YAML from "yaml";
export async function pathExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    }
    catch {
        return false;
    }
}
export async function ensureDir(dirPath) {
    await fs.mkdir(dirPath, { recursive: true });
}
export async function readStructuredFile(filePath) {
    const text = await fs.readFile(filePath, "utf8");
    return parseStructuredText(filePath, text);
}
export function parseStructuredText(filePath, text) {
    if (/\.json$/i.test(filePath)) {
        return JSON.parse(text);
    }
    if (/\.ya?ml$/i.test(filePath)) {
        return YAML.parse(text);
    }
    throw new Error(`Unsupported structured file type: ${path.basename(filePath)}`);
}
export function stringifyStructuredFile(filePath, value) {
    if (/\.json$/i.test(filePath)) {
        return `${JSON.stringify(value, null, 2)}\n`;
    }
    if (/\.ya?ml$/i.test(filePath)) {
        return YAML.stringify(value);
    }
    throw new Error(`Unsupported structured file type: ${path.basename(filePath)}`);
}
export async function readTextFile(filePath) {
    return fs.readFile(filePath, "utf8");
}
//# sourceMappingURL=io.js.map