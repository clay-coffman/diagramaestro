export function workflowMapToArchitectureMapData(data) {
    const stepNumberById = new Map(data.steps.order.map((stepId, index) => [stepId, index + 1]));
    return {
        schemaVersion: 1,
        title: data.title,
        question: data.question,
        lanes: data.lanes,
        nodes: {
            order: data.steps.order,
            byId: Object.fromEntries(data.steps.order.map((stepId) => {
                const step = data.steps.byId[stepId];
                const node = {
                    id: step.id,
                    label: step.label,
                    lane: step.lane,
                    kind: workflowStepKindToArchitectureKind(step.kind),
                    detail: step.detail ?? step.summary,
                    status: step.status,
                    sourceRefs: step.sourceRefs,
                    stepNumber: stepNumberById.get(stepId),
                    summary: step.summary,
                    workflowKind: step.kind
                };
                return [step.id, node];
            }))
        },
        edges: {
            order: data.transitions.order,
            byId: Object.fromEntries(data.transitions.order.map((transitionId) => {
                const transition = data.transitions.byId[transitionId];
                const edge = {
                    id: transition.id,
                    from: transition.from,
                    to: transition.to,
                    label: transition.label ?? transition.condition,
                    kind: workflowTransitionKindToArchitectureKind(transition.kind),
                    outcome: transition.kind === "failure" ? "hard_fail" : transition.kind === "success" ? "success" : "neutral",
                    criticality: transition.criticality,
                    sourceRefs: transition.sourceRefs,
                    condition: transition.condition,
                    workflowKind: transition.kind
                };
                return [transition.id, edge];
            }))
        },
        groups: {
            order: [],
            byId: {}
        },
        views: {
            order: data.views.order,
            byId: Object.fromEntries(data.views.order.map((viewId) => {
                const view = data.views.byId[viewId];
                return [
                    view.id,
                    {
                        id: view.id,
                        label: view.label,
                        description: view.description,
                        includeNodeIds: view.includeStepIds,
                        includeEdgeIds: view.includeTransitionIds,
                        emphasizeNodeIds: view.emphasizeStepIds,
                        emphasizeEdgeIds: view.emphasizeTransitionIds
                    }
                ];
            }))
        },
        legend: {
            order: [],
            byId: {}
        }
    };
}
function workflowStepKindToArchitectureKind(kind) {
    switch (kind) {
        case "start":
            return "entrypoint";
        case "io":
        case "process":
            return "service";
        case "decision":
            return "decision";
        case "datastore":
            return "storage";
        case "external":
            return "external";
        case "human":
            return "human";
        case "write":
            return "database";
        case "failure":
            return "failure";
        case "end":
            return "output";
    }
}
function workflowTransitionKindToArchitectureKind(kind) {
    switch (kind) {
        case "async":
            return "async";
        case "data":
            return "data";
        case "failure":
            return "failure";
        case "write":
            return "write";
        case "read":
            return "read";
        case "review":
            return "review";
        case "success":
        case "control":
            return "control";
    }
}
//# sourceMappingURL=workflow-map.js.map