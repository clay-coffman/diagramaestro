import ElkConstructorImport, {
  type ELK,
  type ElkExtendedEdge,
  type ElkNode
} from "elkjs/lib/elk.bundled.js";
import type { SGraph, SModelElement } from "sprotty-protocol";
import type { ArchitectureMapData } from "./schemas.js";

export interface ArchitectureMapBundle {
  source: ArchitectureMapData;
  displayMode: "architecture" | "workflow";
  sprottyModel: SGraph;
  canvas: {
    width: number;
    height: number;
  };
}

export interface ArchitectureMapBuildOptions {
  mode?: "architecture" | "workflow";
}

interface LayoutNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface LayoutSettings {
  mode: "architecture" | "workflow";
  nodeWidth: number;
  nodeHeight: number;
  laneHeaderWidth: number;
  laneGap: number;
  nodeGapX: number;
  nodeGapY: number;
  padding: number;
}

const ARCHITECTURE_LAYOUT: LayoutSettings = {
  mode: "architecture",
  nodeWidth: 220,
  nodeHeight: 104,
  laneHeaderWidth: 168,
  laneGap: 28,
  nodeGapX: 92,
  nodeGapY: 24,
  padding: 28
};

const WORKFLOW_LAYOUT: LayoutSettings = {
  mode: "workflow",
  nodeWidth: 178,
  nodeHeight: 78,
  laneHeaderWidth: 150,
  laneGap: 22,
  nodeGapX: 108,
  nodeGapY: 18,
  padding: 24
};
const ElkConstructor = ElkConstructorImport as unknown as new () => ELK;

export async function buildArchitectureMapBundle(
  data: ArchitectureMapData,
  options: ArchitectureMapBuildOptions = {}
): Promise<ArchitectureMapBundle> {
  const settings = options.mode === "workflow" ? WORKFLOW_LAYOUT : ARCHITECTURE_LAYOUT;
  const layoutNodes = await layoutNodesWithElk(data, settings);
  const layoutById = new Map(layoutNodes.map((node) => [node.id, node]));
  const laneBounds = computeLaneBounds(data, layoutById, settings);
  const groupBounds = computeGroupBounds(data, layoutById, settings);
  const width = Math.max(
    960,
    Math.ceil(
      Math.max(
        ...layoutNodes.map((node) => node.x + node.width),
        ...laneBounds.map((lane) => lane.x + lane.width),
        ...groupBounds.map((group) => group.x + group.width)
      ) + settings.padding
    )
  );
  const height = Math.max(
    420,
    Math.ceil(
      Math.max(...laneBounds.map((lane) => lane.y + lane.height), ...layoutNodes.map((node) => node.y + node.height)) +
        settings.padding
    )
  );
  const initialZoom = Math.min(1, (settings.mode === "workflow" ? 1040 : 820) / width);

  const children: SModelElement[] = [
    ...laneBounds.map((lane) => ({
      type: "node:dia-lane",
      id: lane.id,
      position: { x: lane.x, y: lane.y },
      size: { width: lane.width, height: lane.height },
      cssClasses: ["dia-lane", `dia-lane-tone-${lane.tone}`, `dia-lane-display-${settings.mode}`],
      data: lane
    })),
    ...groupBounds.map((group) => ({
      type: "node:dia-group",
      id: group.id,
      position: { x: group.x, y: group.y },
      size: { width: group.width, height: group.height },
      cssClasses: ["dia-group", `dia-group-tone-${group.tone}`],
      data: group
    })),
    ...data.edges.order.map((edgeId) => edgeToSprotty(data, edgeId, layoutById, settings.mode)),
    ...data.nodes.order.map((nodeId) => nodeToSprotty(data, nodeId, layoutById, settings.mode))
  ];

  return {
    source: data,
    displayMode: settings.mode,
    sprottyModel: {
      type: "graph",
      id: "dia-architecture-graph",
      scroll: { x: 0, y: 0 },
      zoom: initialZoom,
      size: { width, height },
      canvasBounds: { x: 0, y: 0, width, height },
      children
    },
    canvas: { width, height }
  };
}

async function layoutNodesWithElk(data: ArchitectureMapData, settings: LayoutSettings): Promise<LayoutNode[]> {
  try {
    const elk = new ElkConstructor();
    const graph: ElkNode = {
      id: "root",
      layoutOptions: {
        "elk.algorithm": "layered",
        "elk.direction": "RIGHT",
        "elk.edgeRouting": "ORTHOGONAL",
        "elk.layered.spacing.nodeNodeBetweenLayers": String(settings.nodeGapX),
        "elk.spacing.nodeNode": String(settings.nodeGapY)
      },
      children: data.nodes.order.map((id) => ({ id, width: settings.nodeWidth, height: settings.nodeHeight })),
      edges: data.edges.order.map((id) => {
        const edge = data.edges.byId[id];
        return {
          id,
          sources: [edge.from],
          targets: [edge.to]
        } satisfies ElkExtendedEdge;
      })
    };
    const laidOut = await elk.layout(graph);
    const laidOutNodes = (laidOut.children ?? []) as Array<ElkNode & { x?: number }>;
    const elkPositions = new Map<string, number>(laidOutNodes.map((node) => [node.id, node.x ?? 0]));
    return layoutNodesByLane(data, elkPositions, settings);
  } catch {
    return layoutNodesByLane(data, new Map(), settings);
  }
}

function layoutNodesByLane(
  data: ArchitectureMapData,
  elkXByNode: Map<string, number>,
  settings: LayoutSettings
): LayoutNode[] {
  const levelByNode = computeLevels(data);
  const laneY = new Map<string, number>();
  let cursorY = settings.padding;

  for (const laneId of data.lanes.order) {
    const count = data.nodes.order.filter((nodeId) => data.nodes.byId[nodeId].lane === laneId).length;
    const laneHeight = laneHeightForCount(count, settings);
    laneY.set(laneId, cursorY);
    cursorY += laneHeight + settings.laneGap;
  }

  const laneSlots = new Map<string, number>();
  const maxElkX = Math.max(...Array.from(elkXByNode.values()), 1);
  const levelWidth = settings.nodeWidth + settings.nodeGapX;

  return data.nodes.order.map((nodeId) => {
    const node = data.nodes.byId[nodeId];
    const slot = laneSlots.get(node.lane) ?? 0;
    laneSlots.set(node.lane, slot + 1);
    const normalizedElkX = elkXByNode.has(nodeId)
      ? (elkXByNode.get(nodeId)! / maxElkX) * Math.max(1, Math.max(...levelByNode.values()))
      : levelByNode.get(nodeId) ?? 0;

    return {
      id: nodeId,
      x:
        settings.laneHeaderWidth +
        settings.padding +
        Math.max(levelByNode.get(nodeId) ?? 0, Math.round(normalizedElkX)) * levelWidth,
      y:
        (laneY.get(node.lane) ?? settings.padding) +
        settings.padding +
        slot * (settings.nodeHeight + settings.nodeGapY),
      width: settings.nodeWidth,
      height: settings.nodeHeight
    };
  });
}

function computeLevels(data: ArchitectureMapData): Map<string, number> {
  const levels = new Map(data.nodes.order.map((id) => [id, 0]));

  for (let pass = 0; pass < data.nodes.order.length; pass += 1) {
    let changed = false;
    for (const edgeId of data.edges.order) {
      const edge = data.edges.byId[edgeId];
      const next = (levels.get(edge.from) ?? 0) + 1;
      if (next > (levels.get(edge.to) ?? 0)) {
        levels.set(edge.to, next);
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
  }

  return levels;
}

function computeLaneBounds(
  data: ArchitectureMapData,
  layoutById: Map<string, LayoutNode>,
  settings: LayoutSettings
) {
  const maxRight = Math.max(...Array.from(layoutById.values()).map((node) => node.x + node.width), 720);
  let y = settings.padding;
  return data.lanes.order.map((laneId) => {
    const lane = data.lanes.byId[laneId];
    const count = data.nodes.order.filter((nodeId) => data.nodes.byId[nodeId].lane === laneId).length;
    const height = laneHeightForCount(count, settings);
    const result = {
      id: `lane-${laneId}`,
      laneId,
      label: lane.label,
      detail: lane.detail,
      tone: lane.tone,
      x: settings.padding,
      y,
      width: maxRight,
      height
    };
    y += height + settings.laneGap;
    return result;
  });
}

function computeGroupBounds(data: ArchitectureMapData, layoutById: Map<string, LayoutNode>, settings: LayoutSettings) {
  return data.groups.order.flatMap((groupId) => {
    const group = data.groups.byId[groupId];
    const nodes = group.nodeIds.map((nodeId) => layoutById.get(nodeId)).filter((node): node is LayoutNode => Boolean(node));
    if (nodes.length === 0) {
      return [];
    }
    const minX = Math.min(...nodes.map((node) => node.x));
    const minY = Math.min(...nodes.map((node) => node.y));
    const maxX = Math.max(...nodes.map((node) => node.x + node.width));
    const maxY = Math.max(...nodes.map((node) => node.y + node.height));
    return [
      {
        id: `group-${groupId}`,
        groupId,
        label: group.label,
        detail: group.detail,
        tone: group.tone,
        x: minX - settings.padding / 1.5,
        y: minY - settings.padding - 10,
        width: maxX - minX + (settings.padding / 1.5) * 2,
        height: maxY - minY + settings.padding * 2
      }
    ];
  });
}

function nodeToSprotty(
  data: ArchitectureMapData,
  nodeId: string,
  layoutById: Map<string, LayoutNode>,
  mode: "architecture" | "workflow"
): SModelElement {
  const node = data.nodes.byId[nodeId];
  const layout = layoutById.get(nodeId);
  if (!layout) {
    throw new Error(`Missing architecture layout for node: ${nodeId}`);
  }

  return {
    type: "node:dia",
    id: node.id,
    position: { x: layout.x, y: layout.y },
    size: { width: layout.width, height: layout.height },
    cssClasses: [
      "dia-node",
      `dia-node-kind-${node.kind}`,
      `dia-node-status-${node.status}`,
      node.risk ? `dia-node-risk-${node.risk}` : "dia-node-risk-none",
      `dia-node-display-${mode}`,
      "workflowKind" in node && typeof node.workflowKind === "string" ? `dia-workflow-kind-${node.workflowKind}` : ""
    ].filter(Boolean),
    data: node
  } as SModelElement;
}

function edgeToSprotty(
  data: ArchitectureMapData,
  edgeId: string,
  layoutById: Map<string, LayoutNode>,
  mode: "architecture" | "workflow"
): SModelElement {
  const edge = data.edges.byId[edgeId];
  const from = layoutById.get(edge.from);
  const to = layoutById.get(edge.to);
  const routingPoints =
    from && to
      ? [
          { x: from.x + from.width + Math.max(24, (to.x - (from.x + from.width)) / 2), y: from.y + from.height / 2 },
          { x: from.x + from.width + Math.max(24, (to.x - (from.x + from.width)) / 2), y: to.y + to.height / 2 }
        ]
      : undefined;

  return {
    type: "edge:dia",
    id: edge.id,
    sourceId: edge.from,
    targetId: edge.to,
    routingPoints,
    cssClasses: [
      "dia-edge",
      `dia-edge-kind-${edge.kind}`,
      `dia-edge-outcome-${edge.outcome}`,
      `dia-edge-criticality-${edge.criticality}`,
      `dia-edge-display-${mode}`,
      "workflowKind" in edge && typeof edge.workflowKind === "string" ? `dia-transition-kind-${edge.workflowKind}` : ""
    ].filter(Boolean),
    data: edge
  } as SModelElement;
}

function laneHeightForCount(count: number, settings: LayoutSettings): number {
  return Math.max(
    settings.mode === "workflow" ? 126 : 168,
    settings.padding * 2 + Math.max(1, count) * settings.nodeHeight + Math.max(0, count - 1) * settings.nodeGapY
  );
}
