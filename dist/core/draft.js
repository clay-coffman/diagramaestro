import fs from "node:fs/promises";
import path from "node:path";
import { ensureDir, readStructuredFile, stringifyStructuredFile } from "./io.js";
import { artifactRoot, normalizeSlug } from "./paths.js";
import { architectureDraftSpecSchema, workflowDraftSpecSchema } from "./schemas.js";
export async function writeArchitectureDraftFromFile(projectRoot, slugInput, specFile) {
    const parsed = await readStructuredFile(path.resolve(specFile));
    return writeArchitectureDraft(projectRoot, slugInput, parsed);
}
export async function writeArchitectureDraft(projectRoot, slugInput, input) {
    const slug = normalizeSlug(slugInput);
    const spec = architectureDraftSpecSchema.parse(input);
    validateDraftReferences(spec);
    const root = artifactRoot(projectRoot, slug);
    await ensureDir(path.join(root, "sections"));
    await ensureDir(path.join(root, "data"));
    const manifestPath = path.join(root, "manifest.yaml");
    await Promise.all([
        fs.writeFile(manifestPath, stringifyStructuredFile(manifestPath, draftManifest(spec))),
        fs.writeFile(path.join(root, "sections/intro.mdx"), draftIntro(spec)),
        fs.writeFile(path.join(root, "data/decision-brief.json"), `${JSON.stringify(draftDecisionBrief(spec), null, 2)}\n`),
        fs.writeFile(path.join(root, "data/architecture-map.json"), `${JSON.stringify(draftArchitectureMap(spec), null, 2)}\n`)
    ]);
    return {
        slug,
        artifactRoot: root
    };
}
export async function writeWorkflowDraftFromFile(projectRoot, slugInput, specFile) {
    const parsed = await readStructuredFile(path.resolve(specFile));
    return writeWorkflowDraft(projectRoot, slugInput, parsed);
}
export async function writeWorkflowDraft(projectRoot, slugInput, input) {
    const slug = normalizeSlug(slugInput);
    const spec = workflowDraftSpecSchema.parse(input);
    validateWorkflowDraftReferences(spec);
    const root = artifactRoot(projectRoot, slug);
    await ensureDir(path.join(root, "data"));
    const manifestPath = path.join(root, "manifest.yaml");
    await Promise.all([
        fs.writeFile(manifestPath, stringifyStructuredFile(manifestPath, workflowManifest(spec))),
        fs.writeFile(path.join(root, "data/workflow-map.json"), `${JSON.stringify(workflowMap(spec), null, 2)}\n`)
    ]);
    return {
        slug,
        artifactRoot: root
    };
}
function draftManifest(spec) {
    return {
        schemaVersion: 1,
        title: spec.title,
        description: spec.description ?? "Fast architecture draft rendered from compact source.",
        theme: "technical-report",
        blocks: {
            order: ["overview", "decision", "architecture"],
            byId: {
                overview: {
                    type: "markdown",
                    source: "sections/intro.mdx"
                },
                decision: {
                    type: "decision_brief",
                    data: "data/decision-brief.json"
                },
                architecture: {
                    type: "architecture_map",
                    title: "Architecture Map",
                    data: "data/architecture-map.json",
                    renderer: "sprotty"
                }
            }
        }
    };
}
function workflowManifest(spec) {
    return {
        schemaVersion: 1,
        title: spec.title,
        description: spec.description ?? "Workflow diagram rendered from compact source.",
        theme: "technical-report",
        blocks: {
            order: ["workflow"],
            byId: {
                workflow: {
                    type: "workflow_map",
                    title: "Workflow Map",
                    data: "data/workflow-map.json",
                    renderer: "sprotty"
                }
            }
        }
    };
}
function draftIntro(spec) {
    const description = spec.description ?? "Fast architecture draft.";
    return `# ${spec.title}

${description}

Decision question: ${spec.question}
`;
}
function draftDecisionBrief(spec) {
    return {
        question: spec.question,
        recommendation: spec.recommendation,
        confidence: spec.confidence,
        rationale: spec.rationale,
        linkedNodeIds: []
    };
}
function draftArchitectureMap(spec) {
    return {
        schemaVersion: 1,
        title: spec.title,
        question: spec.question,
        lanes: keyedCollection(spec.lanes),
        nodes: keyedCollection(spec.nodes),
        edges: keyedCollection(spec.edges),
        groups: {
            order: [],
            byId: {}
        },
        views: spec.views.length > 0
            ? keyedCollection(spec.views)
            : {
                order: ["default"],
                byId: {
                    default: {
                        id: "default",
                        label: "Default",
                        emphasizeNodeIds: [],
                        emphasizeEdgeIds: []
                    }
                }
            },
        legend: {
            order: [],
            byId: {}
        }
    };
}
function workflowMap(spec) {
    return {
        schemaVersion: 1,
        title: spec.title,
        question: spec.question,
        lanes: keyedCollection(spec.lanes),
        steps: keyedCollection(spec.steps),
        transitions: keyedCollection(spec.transitions),
        views: spec.views.length > 0
            ? keyedCollection(spec.views)
            : {
                order: ["default"],
                byId: {
                    default: {
                        id: "default",
                        label: "Default",
                        emphasizeStepIds: [],
                        emphasizeTransitionIds: []
                    }
                }
            }
    };
}
function keyedCollection(items) {
    return {
        order: items.map((item) => item.id),
        byId: Object.fromEntries(items.map((item) => [item.id, item]))
    };
}
function validateWorkflowDraftReferences(spec) {
    const issues = [];
    const laneIds = uniqueIds("lanes", spec.lanes, issues);
    const stepIds = uniqueIds("steps", spec.steps, issues);
    const transitionIds = uniqueIds("transitions", spec.transitions, issues);
    uniqueIds("views", spec.views, issues);
    for (const step of spec.steps) {
        if (!laneIds.has(step.lane)) {
            issues.push(`step '${step.id}' references missing lane '${step.lane}'`);
        }
    }
    for (const transition of spec.transitions) {
        if (!stepIds.has(transition.from)) {
            issues.push(`transition '${transition.id}' references missing from step '${transition.from}'`);
        }
        if (!stepIds.has(transition.to)) {
            issues.push(`transition '${transition.id}' references missing to step '${transition.to}'`);
        }
    }
    for (const view of spec.views) {
        for (const stepId of view.includeStepIds ?? []) {
            if (!stepIds.has(stepId)) {
                issues.push(`view '${view.id}' references missing include step '${stepId}'`);
            }
        }
        for (const stepId of view.emphasizeStepIds) {
            if (!stepIds.has(stepId)) {
                issues.push(`view '${view.id}' references missing emphasize step '${stepId}'`);
            }
        }
        for (const transitionId of view.includeTransitionIds ?? []) {
            if (!transitionIds.has(transitionId)) {
                issues.push(`view '${view.id}' references missing include transition '${transitionId}'`);
            }
        }
        for (const transitionId of view.emphasizeTransitionIds) {
            if (!transitionIds.has(transitionId)) {
                issues.push(`view '${view.id}' references missing emphasize transition '${transitionId}'`);
            }
        }
    }
    if (issues.length > 0) {
        throw new Error(`Invalid workflow spec:\n${issues.map((issue) => `- ${issue}`).join("\n")}`);
    }
}
function validateDraftReferences(spec) {
    const issues = [];
    const laneIds = uniqueIds("lanes", spec.lanes, issues);
    const nodeIds = uniqueIds("nodes", spec.nodes, issues);
    const edgeIds = uniqueIds("edges", spec.edges, issues);
    uniqueIds("views", spec.views, issues);
    for (const node of spec.nodes) {
        if (!laneIds.has(node.lane)) {
            issues.push(`node '${node.id}' references missing lane '${node.lane}'`);
        }
    }
    for (const edge of spec.edges) {
        if (!nodeIds.has(edge.from)) {
            issues.push(`edge '${edge.id}' references missing from node '${edge.from}'`);
        }
        if (!nodeIds.has(edge.to)) {
            issues.push(`edge '${edge.id}' references missing to node '${edge.to}'`);
        }
    }
    for (const view of spec.views) {
        for (const nodeId of view.includeNodeIds ?? []) {
            if (!nodeIds.has(nodeId)) {
                issues.push(`view '${view.id}' references missing include node '${nodeId}'`);
            }
        }
        for (const nodeId of view.emphasizeNodeIds) {
            if (!nodeIds.has(nodeId)) {
                issues.push(`view '${view.id}' references missing emphasize node '${nodeId}'`);
            }
        }
        for (const edgeId of view.includeEdgeIds ?? []) {
            if (!edgeIds.has(edgeId)) {
                issues.push(`view '${view.id}' references missing include edge '${edgeId}'`);
            }
        }
        for (const edgeId of view.emphasizeEdgeIds) {
            if (!edgeIds.has(edgeId)) {
                issues.push(`view '${view.id}' references missing emphasize edge '${edgeId}'`);
            }
        }
    }
    if (issues.length > 0) {
        throw new Error(`Invalid draft spec:\n${issues.map((issue) => `- ${issue}`).join("\n")}`);
    }
}
function uniqueIds(label, items, issues) {
    const ids = new Set();
    for (const item of items) {
        if (ids.has(item.id)) {
            issues.push(`duplicate ${label} id '${item.id}'`);
        }
        ids.add(item.id);
    }
    return ids;
}
//# sourceMappingURL=draft.js.map