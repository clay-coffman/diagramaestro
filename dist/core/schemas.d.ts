import { z } from "zod";
export declare const slugSchema: z.ZodString;
export declare const markdownBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"markdown">;
    source: z.ZodString;
}, z.core.$strip>;
export declare const calloutBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"callout">;
    data: z.ZodString;
}, z.core.$strip>;
export declare const comparisonGridBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"comparison_grid">;
    data: z.ZodString;
}, z.core.$strip>;
export declare const decisionMatrixBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"decision_matrix">;
    data: z.ZodString;
}, z.core.$strip>;
export declare const decisionBriefBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"decision_brief">;
    data: z.ZodString;
}, z.core.$strip>;
export declare const flowDiagramBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"flow_diagram">;
    data: z.ZodString;
}, z.core.$strip>;
export declare const architectureMapBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"architecture_map">;
    data: z.ZodString;
    renderer: z.ZodDefault<z.ZodEnum<{
        sprotty: "sprotty";
        static_svg: "static_svg";
    }>>;
}, z.core.$strip>;
export declare const workflowMapBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"workflow_map">;
    data: z.ZodString;
    renderer: z.ZodDefault<z.ZodEnum<{
        sprotty: "sprotty";
        static_svg: "static_svg";
    }>>;
}, z.core.$strip>;
export declare const annotatedCodeBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"annotated_code">;
    source: z.ZodString;
    annotations: z.ZodString;
}, z.core.$strip>;
export declare const diffViewerBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"diff_viewer">;
    data: z.ZodString;
}, z.core.$strip>;
export declare const interactivePlaygroundBlockSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"interactive_playground">;
    data: z.ZodString;
    client: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const blockSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"markdown">;
    source: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"callout">;
    data: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"comparison_grid">;
    data: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"decision_matrix">;
    data: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"decision_brief">;
    data: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"flow_diagram">;
    data: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"architecture_map">;
    data: z.ZodString;
    renderer: z.ZodDefault<z.ZodEnum<{
        sprotty: "sprotty";
        static_svg: "static_svg";
    }>>;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"workflow_map">;
    data: z.ZodString;
    renderer: z.ZodDefault<z.ZodEnum<{
        sprotty: "sprotty";
        static_svg: "static_svg";
    }>>;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"annotated_code">;
    source: z.ZodString;
    annotations: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"diff_viewer">;
    data: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodLiteral<"interactive_playground">;
    data: z.ZodString;
    client: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>], "type">;
export declare const manifestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    theme: z.ZodDefault<z.ZodString>;
    blocks: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodDiscriminatedUnion<[z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"markdown">;
            source: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"callout">;
            data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"comparison_grid">;
            data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"decision_matrix">;
            data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"decision_brief">;
            data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"flow_diagram">;
            data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"architecture_map">;
            data: z.ZodString;
            renderer: z.ZodDefault<z.ZodEnum<{
                sprotty: "sprotty";
                static_svg: "static_svg";
            }>>;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"workflow_map">;
            data: z.ZodString;
            renderer: z.ZodDefault<z.ZodEnum<{
                sprotty: "sprotty";
                static_svg: "static_svg";
            }>>;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"annotated_code">;
            source: z.ZodString;
            annotations: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"diff_viewer">;
            data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            title: z.ZodOptional<z.ZodString>;
            type: z.ZodLiteral<"interactive_playground">;
            data: z.ZodString;
            client: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strip>], "type">>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const calloutDataSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    tone: z.ZodDefault<z.ZodEnum<{
        success: "success";
        info: "info";
        warning: "warning";
        danger: "danger";
    }>>;
    title: z.ZodString;
    body: z.ZodString;
}, z.core.$strip>;
export declare const comparisonGridDataSchema: z.ZodObject<{
    columns: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    rows: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            cells: z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const decisionMatrixDataSchema: z.ZodObject<{
    items: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            severity: z.ZodEnum<{
                low: "low";
                medium: "medium";
                high: "high";
            }>;
            title: z.ZodString;
            rationale: z.ZodString;
            status: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const decisionBriefDataSchema: z.ZodObject<{
    question: z.ZodString;
    recommendation: z.ZodString;
    confidence: z.ZodDefault<z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>>;
    rationale: z.ZodOptional<z.ZodString>;
    options: z.ZodOptional<z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            summary: z.ZodString;
            status: z.ZodDefault<z.ZodEnum<{
                unknown: "unknown";
                recommended: "recommended";
                viable: "viable";
                rejected: "rejected";
            }>>;
            consequence: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    openQuestions: z.ZodOptional<z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            question: z.ZodString;
            owner: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    linkedNodeIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export declare const flowDiagramDataSchema: z.ZodObject<{
    nodes: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            detail: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    edges: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            from: z.ZodString;
            to: z.ZodString;
            label: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const architectureNodeKindSchema: z.ZodEnum<{
    output: "output";
    entrypoint: "entrypoint";
    service: "service";
    agent: "agent";
    llm: "llm";
    validator: "validator";
    storage: "storage";
    database: "database";
    external: "external";
    human: "human";
    decision: "decision";
    failure: "failure";
}>;
export declare const architectureEdgeKindSchema: z.ZodEnum<{
    data: "data";
    failure: "failure";
    sync: "sync";
    async: "async";
    batch: "batch";
    control: "control";
    write: "write";
    read: "read";
    review: "review";
}>;
export declare const workflowStepKindSchema: z.ZodEnum<{
    external: "external";
    human: "human";
    decision: "decision";
    failure: "failure";
    write: "write";
    start: "start";
    process: "process";
    io: "io";
    datastore: "datastore";
    end: "end";
}>;
export declare const workflowTransitionKindSchema: z.ZodEnum<{
    data: "data";
    success: "success";
    failure: "failure";
    async: "async";
    control: "control";
    write: "write";
    read: "read";
    review: "review";
}>;
export declare const architectureMapDataSchema: z.ZodObject<{
    schemaVersion: z.ZodDefault<z.ZodLiteral<1>>;
    title: z.ZodString;
    question: z.ZodOptional<z.ZodString>;
    lanes: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            detail: z.ZodOptional<z.ZodString>;
            tone: z.ZodDefault<z.ZodEnum<{
                input: "input";
                storage: "storage";
                human: "human";
                neutral: "neutral";
                compute: "compute";
                risk: "risk";
            }>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    nodes: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            lane: z.ZodString;
            kind: z.ZodEnum<{
                output: "output";
                entrypoint: "entrypoint";
                service: "service";
                agent: "agent";
                llm: "llm";
                validator: "validator";
                storage: "storage";
                database: "database";
                external: "external";
                human: "human";
                decision: "decision";
                failure: "failure";
            }>;
            detail: z.ZodOptional<z.ZodString>;
            status: z.ZodDefault<z.ZodEnum<{
                success: "success";
                warning: "warning";
                danger: "danger";
                normal: "normal";
                muted: "muted";
            }>>;
            risk: z.ZodOptional<z.ZodEnum<{
                low: "low";
                medium: "medium";
                high: "high";
            }>>;
            owner: z.ZodOptional<z.ZodString>;
            sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    edges: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            from: z.ZodString;
            to: z.ZodString;
            label: z.ZodOptional<z.ZodString>;
            kind: z.ZodDefault<z.ZodEnum<{
                data: "data";
                failure: "failure";
                sync: "sync";
                async: "async";
                batch: "batch";
                control: "control";
                write: "write";
                read: "read";
                review: "review";
            }>>;
            outcome: z.ZodDefault<z.ZodEnum<{
                success: "success";
                neutral: "neutral";
                soft_fail: "soft_fail";
                hard_fail: "hard_fail";
            }>>;
            criticality: z.ZodDefault<z.ZodEnum<{
                low: "low";
                medium: "medium";
                high: "high";
            }>>;
            sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    groups: z.ZodDefault<z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            nodeIds: z.ZodArray<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
            tone: z.ZodDefault<z.ZodEnum<{
                storage: "storage";
                human: "human";
                neutral: "neutral";
                risk: "risk";
            }>>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    views: z.ZodDefault<z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
            includeNodeIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
            includeEdgeIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
            emphasizeNodeIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
            emphasizeEdgeIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    legend: z.ZodDefault<z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const workflowMapDataSchema: z.ZodObject<{
    schemaVersion: z.ZodDefault<z.ZodLiteral<1>>;
    title: z.ZodString;
    question: z.ZodOptional<z.ZodString>;
    lanes: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            detail: z.ZodOptional<z.ZodString>;
            tone: z.ZodDefault<z.ZodEnum<{
                input: "input";
                storage: "storage";
                human: "human";
                neutral: "neutral";
                compute: "compute";
                risk: "risk";
            }>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    steps: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            lane: z.ZodString;
            kind: z.ZodEnum<{
                external: "external";
                human: "human";
                decision: "decision";
                failure: "failure";
                write: "write";
                start: "start";
                process: "process";
                io: "io";
                datastore: "datastore";
                end: "end";
            }>;
            summary: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
            status: z.ZodDefault<z.ZodEnum<{
                success: "success";
                warning: "warning";
                danger: "danger";
                normal: "normal";
                muted: "muted";
            }>>;
            sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    transitions: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            from: z.ZodString;
            to: z.ZodString;
            label: z.ZodOptional<z.ZodString>;
            condition: z.ZodOptional<z.ZodString>;
            kind: z.ZodDefault<z.ZodEnum<{
                data: "data";
                success: "success";
                failure: "failure";
                async: "async";
                control: "control";
                write: "write";
                read: "read";
                review: "review";
            }>>;
            criticality: z.ZodDefault<z.ZodEnum<{
                low: "low";
                medium: "medium";
                high: "high";
            }>>;
            sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    views: z.ZodDefault<z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
            includeStepIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
            includeTransitionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
            emphasizeStepIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
            emphasizeTransitionIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const annotationsDataSchema: z.ZodObject<{
    annotations: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            line: z.ZodNumber;
            title: z.ZodString;
            note: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const diffViewerDataSchema: z.ZodObject<{
    language: z.ZodOptional<z.ZodString>;
    beforeTitle: z.ZodDefault<z.ZodString>;
    afterTitle: z.ZodDefault<z.ZodString>;
    before: z.ZodString;
    after: z.ZodString;
}, z.core.$strip>;
export declare const interactivePlaygroundDataSchema: z.ZodObject<{
    title: z.ZodString;
    target: z.ZodString;
    controls: z.ZodObject<{
        order: z.ZodArray<z.ZodString>;
        byId: z.ZodRecord<z.ZodString, z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            path: z.ZodString;
            min: z.ZodNumber;
            max: z.ZodNumber;
            step: z.ZodNumber;
            value: z.ZodNumber;
            unit: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    notes: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const jsonPatchOperationSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    op: z.ZodLiteral<"add">;
    path: z.ZodString;
    value: z.ZodUnknown;
}, z.core.$strip>, z.ZodObject<{
    op: z.ZodLiteral<"remove">;
    path: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    op: z.ZodLiteral<"replace">;
    path: z.ZodString;
    value: z.ZodUnknown;
}, z.core.$strip>, z.ZodObject<{
    op: z.ZodLiteral<"move">;
    from: z.ZodString;
    path: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    op: z.ZodLiteral<"copy">;
    from: z.ZodString;
    path: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    op: z.ZodLiteral<"test">;
    path: z.ZodString;
    value: z.ZodUnknown;
}, z.core.$strip>], "op">;
export declare const patchEnvelopeSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    artifact: z.ZodOptional<z.ZodString>;
    edits: z.ZodArray<z.ZodObject<{
        target: z.ZodString;
        patch: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            op: z.ZodLiteral<"add">;
            path: z.ZodString;
            value: z.ZodUnknown;
        }, z.core.$strip>, z.ZodObject<{
            op: z.ZodLiteral<"remove">;
            path: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            op: z.ZodLiteral<"replace">;
            path: z.ZodString;
            value: z.ZodUnknown;
        }, z.core.$strip>, z.ZodObject<{
            op: z.ZodLiteral<"move">;
            from: z.ZodString;
            path: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            op: z.ZodLiteral<"copy">;
            from: z.ZodString;
            path: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            op: z.ZodLiteral<"test">;
            path: z.ZodString;
            value: z.ZodUnknown;
        }, z.core.$strip>], "op">>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const architectureDraftSpecSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    question: z.ZodString;
    recommendation: z.ZodString;
    confidence: z.ZodDefault<z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>>;
    rationale: z.ZodOptional<z.ZodString>;
    lanes: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        detail: z.ZodOptional<z.ZodString>;
        tone: z.ZodDefault<z.ZodEnum<{
            input: "input";
            storage: "storage";
            human: "human";
            neutral: "neutral";
            compute: "compute";
            risk: "risk";
        }>>;
    }, z.core.$strip>>;
    nodes: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        lane: z.ZodString;
        kind: z.ZodEnum<{
            output: "output";
            entrypoint: "entrypoint";
            service: "service";
            agent: "agent";
            llm: "llm";
            validator: "validator";
            storage: "storage";
            database: "database";
            external: "external";
            human: "human";
            decision: "decision";
            failure: "failure";
        }>;
        detail: z.ZodOptional<z.ZodString>;
        status: z.ZodDefault<z.ZodEnum<{
            success: "success";
            warning: "warning";
            danger: "danger";
            normal: "normal";
            muted: "muted";
        }>>;
        risk: z.ZodOptional<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        owner: z.ZodOptional<z.ZodString>;
        sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>;
    edges: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        from: z.ZodString;
        to: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        kind: z.ZodDefault<z.ZodEnum<{
            data: "data";
            failure: "failure";
            sync: "sync";
            async: "async";
            batch: "batch";
            control: "control";
            write: "write";
            read: "read";
            review: "review";
        }>>;
        outcome: z.ZodDefault<z.ZodEnum<{
            success: "success";
            neutral: "neutral";
            soft_fail: "soft_fail";
            hard_fail: "hard_fail";
        }>>;
        criticality: z.ZodDefault<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>>;
    views: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        includeNodeIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        includeEdgeIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        emphasizeNodeIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
        emphasizeEdgeIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const workflowDraftSpecSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    question: z.ZodOptional<z.ZodString>;
    lanes: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        detail: z.ZodOptional<z.ZodString>;
        tone: z.ZodDefault<z.ZodEnum<{
            input: "input";
            storage: "storage";
            human: "human";
            neutral: "neutral";
            compute: "compute";
            risk: "risk";
        }>>;
    }, z.core.$strip>>;
    steps: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        lane: z.ZodString;
        kind: z.ZodEnum<{
            external: "external";
            human: "human";
            decision: "decision";
            failure: "failure";
            write: "write";
            start: "start";
            process: "process";
            io: "io";
            datastore: "datastore";
            end: "end";
        }>;
        summary: z.ZodOptional<z.ZodString>;
        detail: z.ZodOptional<z.ZodString>;
        status: z.ZodDefault<z.ZodEnum<{
            success: "success";
            warning: "warning";
            danger: "danger";
            normal: "normal";
            muted: "muted";
        }>>;
        sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>;
    transitions: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        from: z.ZodString;
        to: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        condition: z.ZodOptional<z.ZodString>;
        kind: z.ZodDefault<z.ZodEnum<{
            data: "data";
            success: "success";
            failure: "failure";
            async: "async";
            control: "control";
            write: "write";
            read: "read";
            review: "review";
        }>>;
        criticality: z.ZodDefault<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>>;
    views: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        includeStepIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        includeTransitionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        emphasizeStepIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
        emphasizeTransitionIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export type ArtifactManifest = z.infer<typeof manifestSchema>;
export type ArtifactBlock = z.infer<typeof blockSchema>;
export type ArchitectureMapData = z.infer<typeof architectureMapDataSchema>;
export type WorkflowMapData = z.infer<typeof workflowMapDataSchema>;
export type DecisionBriefData = z.infer<typeof decisionBriefDataSchema>;
export type ArchitectureDraftSpec = z.infer<typeof architectureDraftSpecSchema>;
export type WorkflowDraftSpec = z.infer<typeof workflowDraftSpecSchema>;
export type PatchEnvelope = z.infer<typeof patchEnvelopeSchema>;
export declare const blockDataSchemas: {
    readonly callout: z.ZodObject<{
        id: z.ZodOptional<z.ZodString>;
        tone: z.ZodDefault<z.ZodEnum<{
            success: "success";
            info: "info";
            warning: "warning";
            danger: "danger";
        }>>;
        title: z.ZodString;
        body: z.ZodString;
    }, z.core.$strip>;
    readonly comparison_grid: z.ZodObject<{
        columns: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        rows: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                cells: z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
    }, z.core.$strip>;
    readonly decision_matrix: z.ZodObject<{
        items: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                severity: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                }>;
                title: z.ZodString;
                rationale: z.ZodString;
                status: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
    }, z.core.$strip>;
    readonly decision_brief: z.ZodObject<{
        question: z.ZodString;
        recommendation: z.ZodString;
        confidence: z.ZodDefault<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        rationale: z.ZodOptional<z.ZodString>;
        options: z.ZodOptional<z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                summary: z.ZodString;
                status: z.ZodDefault<z.ZodEnum<{
                    unknown: "unknown";
                    recommended: "recommended";
                    viable: "viable";
                    rejected: "rejected";
                }>>;
                consequence: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        openQuestions: z.ZodOptional<z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                question: z.ZodString;
                owner: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        linkedNodeIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>;
    readonly flow_diagram: z.ZodObject<{
        nodes: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                detail: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        edges: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                from: z.ZodString;
                to: z.ZodString;
                label: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
    }, z.core.$strip>;
    readonly architecture_map: z.ZodObject<{
        schemaVersion: z.ZodDefault<z.ZodLiteral<1>>;
        title: z.ZodString;
        question: z.ZodOptional<z.ZodString>;
        lanes: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                detail: z.ZodOptional<z.ZodString>;
                tone: z.ZodDefault<z.ZodEnum<{
                    input: "input";
                    storage: "storage";
                    human: "human";
                    neutral: "neutral";
                    compute: "compute";
                    risk: "risk";
                }>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        nodes: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                lane: z.ZodString;
                kind: z.ZodEnum<{
                    output: "output";
                    entrypoint: "entrypoint";
                    service: "service";
                    agent: "agent";
                    llm: "llm";
                    validator: "validator";
                    storage: "storage";
                    database: "database";
                    external: "external";
                    human: "human";
                    decision: "decision";
                    failure: "failure";
                }>;
                detail: z.ZodOptional<z.ZodString>;
                status: z.ZodDefault<z.ZodEnum<{
                    success: "success";
                    warning: "warning";
                    danger: "danger";
                    normal: "normal";
                    muted: "muted";
                }>>;
                risk: z.ZodOptional<z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                }>>;
                owner: z.ZodOptional<z.ZodString>;
                sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        edges: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                from: z.ZodString;
                to: z.ZodString;
                label: z.ZodOptional<z.ZodString>;
                kind: z.ZodDefault<z.ZodEnum<{
                    data: "data";
                    failure: "failure";
                    sync: "sync";
                    async: "async";
                    batch: "batch";
                    control: "control";
                    write: "write";
                    read: "read";
                    review: "review";
                }>>;
                outcome: z.ZodDefault<z.ZodEnum<{
                    success: "success";
                    neutral: "neutral";
                    soft_fail: "soft_fail";
                    hard_fail: "hard_fail";
                }>>;
                criticality: z.ZodDefault<z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                }>>;
                sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        groups: z.ZodDefault<z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                nodeIds: z.ZodArray<z.ZodString>;
                detail: z.ZodOptional<z.ZodString>;
                tone: z.ZodDefault<z.ZodEnum<{
                    storage: "storage";
                    human: "human";
                    neutral: "neutral";
                    risk: "risk";
                }>>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        views: z.ZodDefault<z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                description: z.ZodOptional<z.ZodString>;
                includeNodeIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
                includeEdgeIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
                emphasizeNodeIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
                emphasizeEdgeIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        legend: z.ZodDefault<z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                description: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    readonly workflow_map: z.ZodObject<{
        schemaVersion: z.ZodDefault<z.ZodLiteral<1>>;
        title: z.ZodString;
        question: z.ZodOptional<z.ZodString>;
        lanes: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                detail: z.ZodOptional<z.ZodString>;
                tone: z.ZodDefault<z.ZodEnum<{
                    input: "input";
                    storage: "storage";
                    human: "human";
                    neutral: "neutral";
                    compute: "compute";
                    risk: "risk";
                }>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        steps: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                lane: z.ZodString;
                kind: z.ZodEnum<{
                    external: "external";
                    human: "human";
                    decision: "decision";
                    failure: "failure";
                    write: "write";
                    start: "start";
                    process: "process";
                    io: "io";
                    datastore: "datastore";
                    end: "end";
                }>;
                summary: z.ZodOptional<z.ZodString>;
                detail: z.ZodOptional<z.ZodString>;
                status: z.ZodDefault<z.ZodEnum<{
                    success: "success";
                    warning: "warning";
                    danger: "danger";
                    normal: "normal";
                    muted: "muted";
                }>>;
                sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        transitions: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                from: z.ZodString;
                to: z.ZodString;
                label: z.ZodOptional<z.ZodString>;
                condition: z.ZodOptional<z.ZodString>;
                kind: z.ZodDefault<z.ZodEnum<{
                    data: "data";
                    success: "success";
                    failure: "failure";
                    async: "async";
                    control: "control";
                    write: "write";
                    read: "read";
                    review: "review";
                }>>;
                criticality: z.ZodDefault<z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                }>>;
                sourceRefs: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        views: z.ZodDefault<z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                description: z.ZodOptional<z.ZodString>;
                includeStepIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
                includeTransitionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
                emphasizeStepIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
                emphasizeTransitionIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    readonly diff_viewer: z.ZodObject<{
        language: z.ZodOptional<z.ZodString>;
        beforeTitle: z.ZodDefault<z.ZodString>;
        afterTitle: z.ZodDefault<z.ZodString>;
        before: z.ZodString;
        after: z.ZodString;
    }, z.core.$strip>;
    readonly interactive_playground: z.ZodObject<{
        title: z.ZodString;
        target: z.ZodString;
        controls: z.ZodObject<{
            order: z.ZodArray<z.ZodString>;
            byId: z.ZodRecord<z.ZodString, z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                path: z.ZodString;
                min: z.ZodNumber;
                max: z.ZodNumber;
                step: z.ZodNumber;
                value: z.ZodNumber;
                unit: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        notes: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
};
