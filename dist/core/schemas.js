import { z } from "zod";
export const slugSchema = z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*$/, "Use lowercase letters, numbers, and hyphens.");
const relativePathSchema = z
    .string()
    .min(1)
    .refine((value) => !value.startsWith("/"), "Path must be relative.")
    .refine((value) => !value.split(/[\\/]/).includes(".."), "Path cannot contain '..'.");
const blockBaseSchema = z.object({
    title: z.string().optional()
});
export const markdownBlockSchema = blockBaseSchema.extend({
    type: z.literal("markdown"),
    source: relativePathSchema
});
export const calloutBlockSchema = blockBaseSchema.extend({
    type: z.literal("callout"),
    data: relativePathSchema
});
export const comparisonGridBlockSchema = blockBaseSchema.extend({
    type: z.literal("comparison_grid"),
    data: relativePathSchema
});
export const decisionMatrixBlockSchema = blockBaseSchema.extend({
    type: z.literal("decision_matrix"),
    data: relativePathSchema
});
export const decisionBriefBlockSchema = blockBaseSchema.extend({
    type: z.literal("decision_brief"),
    data: relativePathSchema
});
export const flowDiagramBlockSchema = blockBaseSchema.extend({
    type: z.literal("flow_diagram"),
    data: relativePathSchema
});
export const architectureMapBlockSchema = blockBaseSchema.extend({
    type: z.literal("architecture_map"),
    data: relativePathSchema,
    renderer: z.enum(["sprotty", "static_svg"]).default("sprotty")
});
export const workflowMapBlockSchema = blockBaseSchema.extend({
    type: z.literal("workflow_map"),
    data: relativePathSchema,
    renderer: z.enum(["sprotty", "static_svg"]).default("sprotty")
});
export const annotatedCodeBlockSchema = blockBaseSchema.extend({
    type: z.literal("annotated_code"),
    source: relativePathSchema,
    annotations: relativePathSchema
});
export const diffViewerBlockSchema = blockBaseSchema.extend({
    type: z.literal("diff_viewer"),
    data: relativePathSchema
});
export const interactivePlaygroundBlockSchema = blockBaseSchema.extend({
    type: z.literal("interactive_playground"),
    data: relativePathSchema,
    client: z.boolean().optional()
});
export const blockSchema = z.discriminatedUnion("type", [
    markdownBlockSchema,
    calloutBlockSchema,
    comparisonGridBlockSchema,
    decisionMatrixBlockSchema,
    decisionBriefBlockSchema,
    flowDiagramBlockSchema,
    architectureMapBlockSchema,
    workflowMapBlockSchema,
    annotatedCodeBlockSchema,
    diffViewerBlockSchema,
    interactivePlaygroundBlockSchema
]);
export const manifestSchema = z.object({
    schemaVersion: z.literal(1),
    title: z.string().min(1),
    description: z.string().optional(),
    theme: z.string().default("technical-report"),
    blocks: z.object({
        order: z.array(z.string().min(1)),
        byId: z.record(z.string(), blockSchema)
    })
});
const keyedIdSchema = z.string().min(1);
export const calloutDataSchema = z.object({
    id: z.string().optional(),
    tone: z.enum(["info", "success", "warning", "danger"]).default("info"),
    title: z.string().min(1),
    body: z.string().min(1)
});
export const comparisonGridDataSchema = z.object({
    columns: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1)
        }))
    }),
    rows: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            cells: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
        }))
    })
});
export const decisionMatrixDataSchema = z.object({
    items: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            severity: z.enum(["low", "medium", "high"]),
            title: z.string().min(1),
            rationale: z.string().min(1),
            status: z.string().optional()
        }))
    })
});
export const decisionBriefDataSchema = z.object({
    question: z.string().min(1),
    recommendation: z.string().min(1),
    confidence: z.enum(["low", "medium", "high"]).default("medium"),
    rationale: z.string().optional(),
    options: z
        .object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            summary: z.string().min(1),
            status: z.enum(["recommended", "viable", "rejected", "unknown"]).default("unknown"),
            consequence: z.string().optional()
        }))
    })
        .optional(),
    openQuestions: z
        .object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            question: z.string().min(1),
            owner: z.string().optional()
        }))
    })
        .optional(),
    linkedNodeIds: z.array(keyedIdSchema).default([])
});
export const flowDiagramDataSchema = z.object({
    nodes: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            detail: z.string().optional()
        }))
    }),
    edges: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            from: keyedIdSchema,
            to: keyedIdSchema,
            label: z.string().optional()
        }))
    })
});
export const architectureNodeKindSchema = z.enum([
    "entrypoint",
    "service",
    "agent",
    "llm",
    "validator",
    "storage",
    "database",
    "external",
    "human",
    "decision",
    "failure",
    "output"
]);
export const architectureEdgeKindSchema = z.enum([
    "sync",
    "async",
    "batch",
    "data",
    "control",
    "failure",
    "write",
    "read",
    "review"
]);
const laneToneSchema = z.enum(["neutral", "input", "compute", "risk", "storage", "human"]);
const workflowStatusSchema = z.enum(["normal", "success", "warning", "danger", "muted"]);
const workflowCriticalitySchema = z.enum(["low", "medium", "high"]);
export const workflowStepKindSchema = z.enum([
    "start",
    "process",
    "io",
    "decision",
    "datastore",
    "external",
    "human",
    "write",
    "failure",
    "end"
]);
export const workflowTransitionKindSchema = z.enum([
    "control",
    "data",
    "success",
    "failure",
    "async",
    "write",
    "read",
    "review"
]);
const workflowLaneSchema = z.object({
    id: keyedIdSchema,
    label: z.string().min(1).max(18, "Keep workflow lane labels to 18 characters or fewer."),
    detail: z.string().optional(),
    tone: laneToneSchema.default("neutral")
});
const workflowStepSchema = z.object({
    id: keyedIdSchema,
    label: z.string().min(1).max(32, "Keep workflow step labels to 32 characters or fewer."),
    lane: keyedIdSchema,
    kind: workflowStepKindSchema,
    summary: z.string().max(120, "Keep workflow summaries to 120 characters or fewer.").optional(),
    detail: z.string().optional(),
    status: workflowStatusSchema.default("normal"),
    sourceRefs: z.array(z.string().min(1)).default([])
});
const workflowTransitionSchema = z.object({
    id: keyedIdSchema,
    from: keyedIdSchema,
    to: keyedIdSchema,
    label: z.string().max(24, "Keep workflow edge labels to 24 characters or fewer.").optional(),
    condition: z.string().max(48, "Keep workflow transition conditions to 48 characters or fewer.").optional(),
    kind: workflowTransitionKindSchema.default("control"),
    criticality: workflowCriticalitySchema.default("medium"),
    sourceRefs: z.array(z.string().min(1)).default([])
});
const workflowViewSchema = z.object({
    id: keyedIdSchema,
    label: z.string().min(1).max(24, "Keep workflow view labels to 24 characters or fewer."),
    description: z.string().optional(),
    includeStepIds: z.array(keyedIdSchema).optional(),
    includeTransitionIds: z.array(keyedIdSchema).optional(),
    emphasizeStepIds: z.array(keyedIdSchema).default([]),
    emphasizeTransitionIds: z.array(keyedIdSchema).default([])
});
export const architectureMapDataSchema = z.object({
    schemaVersion: z.literal(1).default(1),
    title: z.string().min(1),
    question: z.string().min(1).optional(),
    lanes: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            detail: z.string().optional(),
            tone: z.enum(["neutral", "input", "compute", "risk", "storage", "human"]).default("neutral")
        }))
    }),
    nodes: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            lane: keyedIdSchema,
            kind: architectureNodeKindSchema,
            detail: z.string().optional(),
            status: z.enum(["normal", "success", "warning", "danger", "muted"]).default("normal"),
            risk: z.enum(["low", "medium", "high"]).optional(),
            owner: z.string().optional(),
            sourceRefs: z.array(z.string().min(1)).default([])
        }))
    }),
    edges: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            from: keyedIdSchema,
            to: keyedIdSchema,
            label: z.string().optional(),
            kind: architectureEdgeKindSchema.default("control"),
            outcome: z.enum(["success", "soft_fail", "hard_fail", "neutral"]).default("neutral"),
            criticality: z.enum(["low", "medium", "high"]).default("medium"),
            sourceRefs: z.array(z.string().min(1)).default([])
        }))
    }),
    groups: z
        .object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            nodeIds: z.array(keyedIdSchema).min(1),
            detail: z.string().optional(),
            tone: z.enum(["neutral", "risk", "storage", "human"]).default("neutral")
        }))
    })
        .default({ order: [], byId: {} }),
    views: z
        .object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            description: z.string().optional(),
            includeNodeIds: z.array(keyedIdSchema).optional(),
            includeEdgeIds: z.array(keyedIdSchema).optional(),
            emphasizeNodeIds: z.array(keyedIdSchema).default([]),
            emphasizeEdgeIds: z.array(keyedIdSchema).default([])
        }))
    })
        .default({
        order: ["default"],
        byId: {
            default: {
                id: "default",
                label: "Default",
                emphasizeNodeIds: [],
                emphasizeEdgeIds: []
            }
        }
    }),
    legend: z
        .object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            description: z.string().optional()
        }))
    })
        .default({ order: [], byId: {} })
});
export const workflowMapDataSchema = z.object({
    schemaVersion: z.literal(1).default(1),
    title: z.string().min(1),
    question: z.string().min(1).optional(),
    lanes: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), workflowLaneSchema)
    }),
    steps: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), workflowStepSchema)
    }),
    transitions: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), workflowTransitionSchema)
    }),
    views: z
        .object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), workflowViewSchema)
    })
        .default({
        order: ["default"],
        byId: {
            default: {
                id: "default",
                label: "Default",
                emphasizeStepIds: [],
                emphasizeTransitionIds: []
            }
        }
    })
});
export const annotationsDataSchema = z.object({
    annotations: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            line: z.number().int().positive(),
            title: z.string().min(1),
            note: z.string().min(1)
        }))
    })
});
export const diffViewerDataSchema = z.object({
    language: z.string().optional(),
    beforeTitle: z.string().default("Before"),
    afterTitle: z.string().default("After"),
    before: z.string(),
    after: z.string()
});
export const interactivePlaygroundDataSchema = z.object({
    title: z.string().min(1),
    target: relativePathSchema,
    controls: z.object({
        order: z.array(keyedIdSchema),
        byId: z.record(z.string(), z.object({
            id: keyedIdSchema,
            label: z.string().min(1),
            path: z.string().startsWith("/"),
            min: z.number(),
            max: z.number(),
            step: z.number().positive(),
            value: z.number(),
            unit: z.string().optional()
        }))
    }),
    notes: z.string().optional()
});
const patchPathSchema = z.string().startsWith("/");
export const jsonPatchOperationSchema = z.discriminatedUnion("op", [
    z.object({ op: z.literal("add"), path: patchPathSchema, value: z.unknown() }),
    z.object({ op: z.literal("remove"), path: patchPathSchema }),
    z.object({ op: z.literal("replace"), path: patchPathSchema, value: z.unknown() }),
    z.object({ op: z.literal("move"), from: patchPathSchema, path: patchPathSchema }),
    z.object({ op: z.literal("copy"), from: patchPathSchema, path: patchPathSchema }),
    z.object({ op: z.literal("test"), path: patchPathSchema, value: z.unknown() })
]);
export const patchEnvelopeSchema = z.object({
    schemaVersion: z.literal(1),
    artifact: slugSchema.optional(),
    edits: z
        .array(z.object({
        target: relativePathSchema,
        patch: z.array(jsonPatchOperationSchema).min(1)
    }))
        .min(1)
});
export const architectureDraftSpecSchema = z.object({
    schemaVersion: z.literal(1),
    title: z.string().min(1),
    description: z.string().optional(),
    question: z.string().min(1),
    recommendation: z.string().min(1),
    confidence: z.enum(["low", "medium", "high"]).default("medium"),
    rationale: z.string().optional(),
    lanes: z
        .array(z.object({
        id: keyedIdSchema,
        label: z.string().min(1),
        detail: z.string().optional(),
        tone: z.enum(["neutral", "input", "compute", "risk", "storage", "human"]).default("neutral")
    }))
        .min(1),
    nodes: z
        .array(z.object({
        id: keyedIdSchema,
        label: z.string().min(1),
        lane: keyedIdSchema,
        kind: architectureNodeKindSchema,
        detail: z.string().optional(),
        status: z.enum(["normal", "success", "warning", "danger", "muted"]).default("normal"),
        risk: z.enum(["low", "medium", "high"]).optional(),
        owner: z.string().optional(),
        sourceRefs: z.array(z.string().min(1)).default([])
    }))
        .min(1),
    edges: z
        .array(z.object({
        id: keyedIdSchema,
        from: keyedIdSchema,
        to: keyedIdSchema,
        label: z.string().optional(),
        kind: architectureEdgeKindSchema.default("control"),
        outcome: z.enum(["success", "soft_fail", "hard_fail", "neutral"]).default("neutral"),
        criticality: z.enum(["low", "medium", "high"]).default("medium"),
        sourceRefs: z.array(z.string().min(1)).default([])
    }))
        .default([]),
    views: z
        .array(z.object({
        id: keyedIdSchema,
        label: z.string().min(1),
        description: z.string().optional(),
        includeNodeIds: z.array(keyedIdSchema).optional(),
        includeEdgeIds: z.array(keyedIdSchema).optional(),
        emphasizeNodeIds: z.array(keyedIdSchema).default([]),
        emphasizeEdgeIds: z.array(keyedIdSchema).default([])
    }))
        .default([])
});
export const workflowDraftSpecSchema = z.object({
    schemaVersion: z.literal(1),
    title: z.string().min(1),
    description: z.string().optional(),
    question: z.string().min(1).optional(),
    lanes: z.array(workflowLaneSchema).min(1),
    steps: z.array(workflowStepSchema).min(1),
    transitions: z.array(workflowTransitionSchema).default([]),
    views: z.array(workflowViewSchema).default([])
});
export const blockDataSchemas = {
    callout: calloutDataSchema,
    comparison_grid: comparisonGridDataSchema,
    decision_matrix: decisionMatrixDataSchema,
    decision_brief: decisionBriefDataSchema,
    flow_diagram: flowDiagramDataSchema,
    architecture_map: architectureMapDataSchema,
    workflow_map: workflowMapDataSchema,
    diff_viewer: diffViewerDataSchema,
    interactive_playground: interactivePlaygroundDataSchema
};
//# sourceMappingURL=schemas.js.map