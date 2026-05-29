import fs from "node:fs/promises";
import path from "node:path";
import { ZodError } from "zod";
import { MANIFEST_FILE } from "./constants.js";
import { pathExists, readStructuredFile } from "./io.js";
import { artifactRoot, getProjectPaths, isStructuredPath, normalizeSlug, resolveInside } from "./paths.js";
import { annotationsDataSchema, architectureMapDataSchema, blockDataSchemas, manifestSchema, workflowMapDataSchema } from "./schemas.js";
export function formatZodError(error) {
    return error.issues
        .map((issue) => {
        const issuePath = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
        return `${issuePath}${issue.message}`;
    })
        .join("; ");
}
export async function listArtifactSlugs(projectRoot) {
    const paths = getProjectPaths(projectRoot);
    if (!(await pathExists(paths.artifactsDir))) {
        return [];
    }
    const entries = await fs.readdir(paths.artifactsDir, { withFileTypes: true });
    return entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => {
        try {
            return normalizeSlug(name) === name;
        }
        catch {
            return false;
        }
    })
        .sort();
}
export async function readStructuredWithOverrides(filePath, overrides) {
    const resolved = path.resolve(filePath);
    if (overrides?.has(resolved)) {
        return overrides.get(resolved);
    }
    return readStructuredFile(resolved);
}
export async function loadManifest(projectRoot, slug, overrides) {
    const manifestPath = path.join(artifactRoot(projectRoot, slug), MANIFEST_FILE);
    const parsed = await readStructuredWithOverrides(manifestPath, overrides);
    return manifestSchema.parse(parsed);
}
export async function validateArtifacts(projectRoot, slug, overrides) {
    const slugs = slug ? [normalizeSlug(slug)] : await listArtifactSlugs(projectRoot);
    const issues = [];
    if (slugs.length === 0) {
        issues.push({
            level: "warning",
            message: "No artifacts found."
        });
    }
    for (const artifactSlug of slugs) {
        issues.push(...(await validateOneArtifact(projectRoot, artifactSlug, overrides)));
    }
    return {
        ok: issues.every((issue) => issue.level !== "error"),
        issues
    };
}
async function validateOneArtifact(projectRoot, slug, overrides) {
    const issues = [];
    const root = artifactRoot(projectRoot, slug);
    const manifestPath = path.join(root, MANIFEST_FILE);
    if (!(await pathExists(root))) {
        return [
            {
                level: "error",
                file: root,
                message: `Artifact does not exist: ${slug}`
            }
        ];
    }
    let manifest;
    try {
        manifest = await loadManifest(projectRoot, slug, overrides);
    }
    catch (error) {
        return [
            {
                level: "error",
                file: manifestPath,
                message: error instanceof ZodError ? formatZodError(error) : String(error)
            }
        ];
    }
    issues.push(...validateBlockIds(manifest, manifestPath));
    issues.push(...validateWorkflowBlockOrder(manifest, manifestPath));
    for (const blockId of manifest.blocks.order) {
        const block = manifest.blocks.byId[blockId];
        if (!block) {
            continue;
        }
        issues.push(...(await validateBlock(projectRoot, slug, blockId, block, overrides)));
    }
    return issues;
}
function validateWorkflowBlockOrder(manifest, manifestPath) {
    const firstWorkflowIndex = manifest.blocks.order.findIndex((blockId) => manifest.blocks.byId[blockId]?.type === "workflow_map");
    if (firstWorkflowIndex <= 0) {
        return [];
    }
    return [
        {
            level: "warning",
            file: manifestPath,
            message: "workflow_map should be the first block when the artifact is meant to be a workflow diagram"
        }
    ];
}
function validateBlockIds(manifest, manifestPath) {
    const issues = [];
    const order = manifest.blocks.order;
    const byIdKeys = Object.keys(manifest.blocks.byId);
    const seen = new Set();
    for (const blockId of order) {
        if (seen.has(blockId)) {
            issues.push({
                level: "error",
                file: manifestPath,
                message: `Duplicate block id in order: ${blockId}`
            });
        }
        seen.add(blockId);
        if (!(blockId in manifest.blocks.byId)) {
            issues.push({
                level: "error",
                file: manifestPath,
                message: `Block order references missing block: ${blockId}`
            });
        }
    }
    for (const blockId of byIdKeys) {
        if (!seen.has(blockId)) {
            issues.push({
                level: "error",
                file: manifestPath,
                message: `Block exists in byId but is missing from order: ${blockId}`
            });
        }
    }
    return issues;
}
async function validateBlock(projectRoot, slug, blockId, block, overrides) {
    const issues = [];
    const root = artifactRoot(projectRoot, slug);
    if ("source" in block) {
        const sourcePath = await validateExistingRelativeFile(root, block.source, `${blockId}.source`);
        issues.push(...sourcePath.issues);
        if (block.type === "markdown" && !/\.(md|mdx)$/i.test(block.source)) {
            issues.push({
                level: "error",
                file: block.source,
                message: `${blockId}.source must be .md or .mdx`
            });
        }
    }
    if ("data" in block) {
        const dataPath = await validateExistingRelativeFile(root, block.data, `${blockId}.data`);
        issues.push(...dataPath.issues);
        if (dataPath.filePath) {
            issues.push(...(await validateDataFile(block, dataPath.filePath, overrides)));
        }
    }
    if (block.type === "annotated_code") {
        const annotationsPath = await validateExistingRelativeFile(root, block.annotations, `${blockId}.annotations`);
        issues.push(...annotationsPath.issues);
        if (annotationsPath.filePath) {
            issues.push(...(await validateStructuredSchema(annotationsPath.filePath, annotationsDataSchema, `${blockId}.annotations`, overrides)));
        }
    }
    return issues;
}
async function validateExistingRelativeFile(root, relativePath, label) {
    const issues = [];
    let filePath;
    try {
        filePath = resolveInside(root, relativePath);
    }
    catch (error) {
        return {
            issues: [
                {
                    level: "error",
                    file: relativePath,
                    message: `${label}: ${error instanceof Error ? error.message : String(error)}`
                }
            ]
        };
    }
    try {
        const [rootReal, fileReal] = await Promise.all([fs.realpath(root), fs.realpath(filePath)]);
        const relative = path.relative(rootReal, fileReal);
        if (relative.startsWith("..") || path.isAbsolute(relative)) {
            issues.push({
                level: "error",
                file: relativePath,
                message: `${label}: symlink target escapes artifact root`
            });
        }
    }
    catch {
        issues.push({
            level: "error",
            file: relativePath,
            message: `${label}: file does not exist`
        });
    }
    return { filePath, issues };
}
async function validateDataFile(block, filePath, overrides) {
    if (!isStructuredPath(filePath)) {
        return [
            {
                level: "error",
                file: filePath,
                message: `${block.type} data must be JSON or YAML`
            }
        ];
    }
    if (block.type in blockDataSchemas) {
        if (block.type === "architecture_map") {
            return validateArchitectureMapData(filePath, overrides);
        }
        if (block.type === "workflow_map") {
            return validateWorkflowMapData(filePath, overrides);
        }
        const schema = blockDataSchemas[block.type];
        return validateStructuredSchema(filePath, schema, `${block.type}.data`, overrides);
    }
    return [];
}
async function validateArchitectureMapData(filePath, overrides) {
    try {
        const parsed = await readStructuredWithOverrides(filePath, overrides);
        const result = architectureMapDataSchema.safeParse(parsed);
        if (!result.success) {
            return [
                {
                    level: "error",
                    file: filePath,
                    message: `architecture_map.data: ${formatZodError(result.error)}`
                }
            ];
        }
        return [
            ...validateKeyedCollections(result.data, filePath),
            ...validateArchitectureMapReferences(result.data, filePath)
        ];
    }
    catch (error) {
        return [
            {
                level: "error",
                file: filePath,
                message: `architecture_map.data: ${error instanceof Error ? error.message : String(error)}`
            }
        ];
    }
}
async function validateWorkflowMapData(filePath, overrides) {
    try {
        const parsed = await readStructuredWithOverrides(filePath, overrides);
        const result = workflowMapDataSchema.safeParse(parsed);
        if (!result.success) {
            return [
                {
                    level: "error",
                    file: filePath,
                    message: `workflow_map.data: ${formatZodError(result.error)}`
                }
            ];
        }
        return [
            ...validateKeyedCollections(result.data, filePath),
            ...validateWorkflowMapReferences(result.data, filePath),
            ...validateWorkflowMapQuality(result.data, filePath)
        ];
    }
    catch (error) {
        return [
            {
                level: "error",
                file: filePath,
                message: `workflow_map.data: ${error instanceof Error ? error.message : String(error)}`
            }
        ];
    }
}
function validateArchitectureMapReferences(data, filePath) {
    const issues = [];
    const laneIds = new Set(data.lanes.order);
    const nodeIds = new Set(data.nodes.order);
    const edgeIds = new Set(data.edges.order);
    for (const node of Object.values(data.nodes.byId)) {
        if (!laneIds.has(node.lane)) {
            issues.push({
                level: "error",
                file: filePath,
                message: `nodes.byId.${node.id}.lane references missing lane: ${node.lane}`
            });
        }
    }
    for (const edge of Object.values(data.edges.byId)) {
        if (!nodeIds.has(edge.from)) {
            issues.push({
                level: "error",
                file: filePath,
                message: `edges.byId.${edge.id}.from references missing node: ${edge.from}`
            });
        }
        if (!nodeIds.has(edge.to)) {
            issues.push({
                level: "error",
                file: filePath,
                message: `edges.byId.${edge.id}.to references missing node: ${edge.to}`
            });
        }
    }
    for (const group of Object.values(data.groups.byId)) {
        for (const nodeId of group.nodeIds) {
            if (!nodeIds.has(nodeId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `groups.byId.${group.id}.nodeIds references missing node: ${nodeId}`
                });
            }
        }
    }
    for (const view of Object.values(data.views.byId)) {
        for (const nodeId of view.includeNodeIds ?? []) {
            if (!nodeIds.has(nodeId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `views.byId.${view.id}.includeNodeIds references missing node: ${nodeId}`
                });
            }
        }
        for (const nodeId of view.emphasizeNodeIds) {
            if (!nodeIds.has(nodeId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `views.byId.${view.id}.emphasizeNodeIds references missing node: ${nodeId}`
                });
            }
        }
        for (const edgeId of view.includeEdgeIds ?? []) {
            if (!edgeIds.has(edgeId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `views.byId.${view.id}.includeEdgeIds references missing edge: ${edgeId}`
                });
            }
        }
        for (const edgeId of view.emphasizeEdgeIds) {
            if (!edgeIds.has(edgeId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `views.byId.${view.id}.emphasizeEdgeIds references missing edge: ${edgeId}`
                });
            }
        }
    }
    return issues;
}
function validateWorkflowMapReferences(data, filePath) {
    const issues = [];
    const laneIds = new Set(data.lanes.order);
    const stepIds = new Set(data.steps.order);
    const transitionIds = new Set(data.transitions.order);
    for (const step of Object.values(data.steps.byId)) {
        if (!laneIds.has(step.lane)) {
            issues.push({
                level: "error",
                file: filePath,
                message: `steps.byId.${step.id}.lane references missing lane: ${step.lane}`
            });
        }
    }
    for (const transition of Object.values(data.transitions.byId)) {
        if (!stepIds.has(transition.from)) {
            issues.push({
                level: "error",
                file: filePath,
                message: `transitions.byId.${transition.id}.from references missing step: ${transition.from}`
            });
        }
        if (!stepIds.has(transition.to)) {
            issues.push({
                level: "error",
                file: filePath,
                message: `transitions.byId.${transition.id}.to references missing step: ${transition.to}`
            });
        }
    }
    for (const view of Object.values(data.views.byId)) {
        for (const stepId of view.includeStepIds ?? []) {
            if (!stepIds.has(stepId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `views.byId.${view.id}.includeStepIds references missing step: ${stepId}`
                });
            }
        }
        for (const stepId of view.emphasizeStepIds) {
            if (!stepIds.has(stepId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `views.byId.${view.id}.emphasizeStepIds references missing step: ${stepId}`
                });
            }
        }
        for (const transitionId of view.includeTransitionIds ?? []) {
            if (!transitionIds.has(transitionId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `views.byId.${view.id}.includeTransitionIds references missing transition: ${transitionId}`
                });
            }
        }
        for (const transitionId of view.emphasizeTransitionIds) {
            if (!transitionIds.has(transitionId)) {
                issues.push({
                    level: "error",
                    file: filePath,
                    message: `views.byId.${view.id}.emphasizeTransitionIds references missing transition: ${transitionId}`
                });
            }
        }
    }
    return issues;
}
function validateWorkflowMapQuality(data, filePath) {
    if (data.steps.order.length <= 14) {
        return [];
    }
    return [
        {
            level: "warning",
            file: filePath,
            message: "workflow_map has more than 14 steps; consider splitting it into filtered views or a smaller first-pass map"
        }
    ];
}
async function validateStructuredSchema(filePath, schema, label, overrides) {
    try {
        const parsed = await readStructuredWithOverrides(filePath, overrides);
        const result = schema.safeParse(parsed);
        if (!result.success) {
            return [
                {
                    level: "error",
                    file: filePath,
                    message: `${label}: ${formatZodError(result.error)}`
                }
            ];
        }
        return validateKeyedCollections(result.data, filePath);
    }
    catch (error) {
        return [
            {
                level: "error",
                file: filePath,
                message: `${label}: ${error instanceof Error ? error.message : String(error)}`
            }
        ];
    }
}
function validateKeyedCollections(value, filePath) {
    const issues = [];
    function visit(node, trail) {
        if (!node || typeof node !== "object") {
            return;
        }
        const candidate = node;
        if (Array.isArray(candidate.order) && candidate.byId && typeof candidate.byId === "object") {
            const order = candidate.order;
            const byId = candidate.byId;
            const seen = new Set();
            for (const id of order) {
                if (typeof id !== "string") {
                    issues.push({ level: "error", file: filePath, message: `${trail}.order contains a non-string id` });
                    continue;
                }
                if (seen.has(id)) {
                    issues.push({ level: "error", file: filePath, message: `${trail}.order has duplicate id: ${id}` });
                }
                seen.add(id);
                if (!(id in byId)) {
                    issues.push({ level: "error", file: filePath, message: `${trail}.order references missing id: ${id}` });
                }
            }
            for (const [key, item] of Object.entries(byId)) {
                if (!seen.has(key)) {
                    issues.push({ level: "error", file: filePath, message: `${trail}.byId.${key} is missing from order` });
                }
                if (item && typeof item === "object" && "id" in item && item.id !== key) {
                    issues.push({
                        level: "error",
                        file: filePath,
                        message: `${trail}.byId.${key}.id must match its key`
                    });
                }
            }
        }
        for (const [key, child] of Object.entries(node)) {
            visit(child, trail ? `${trail}.${key}` : key);
        }
    }
    visit(value, "");
    return issues;
}
//# sourceMappingURL=validate.js.map