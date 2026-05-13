import ElkConstructorImport, {
  type ELK,
  type ElkExtendedEdge,
  type ElkNode
} from "elkjs/lib/elk.bundled.js";
import type { SGraph, SModelElement } from "sprotty-protocol";
import type { ArchitectureMapData } from "./schemas.js";

export interface ArchitectureMapBundle {
  source: ArchitectureMapData;
  sprottyModel: SGraph;
  canvas: {
    width: number;
    height: number;
  };
}

interface LayoutNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

const NODE_WIDTH = 220;
const NODE_HEIGHT = 104;
const LANE_HEADER_WIDTH = 168;
const LANE_GAP = 28;
const NODE_GAP_X = 92;
const NODE_GAP_Y = 24;
const PADDING = 28;
const ElkConstructor = ElkConstructorImport as unknown as new () => ELK;

export async function buildArchitectureMapBundle(data: ArchitectureMapData): Promise<ArchitectureMapBundle> {
  const layoutNodes = await layoutNodesWithElk(data);
  const layoutById = new Map(layoutNodes.map((node) => [node.id, node]));
  const laneBounds = computeLaneBounds(data, layoutById);
  const groupBounds = computeGroupBounds(data, layoutById);
  const width = Math.max(
    960,
    Math.ceil(
      Math.max(
        ...layoutNodes.map((node) => node.x + node.width),
        ...laneBounds.map((lane) => lane.x + lane.width),
        ...groupBounds.map((group) => group.x + group.width)
      ) + PADDING
    )
  );
  const height = Math.max(
    420,
    Math.ceil(Math.max(...laneBounds.map((lane) => lane.y + lane.height), ...layoutNodes.map((node) => node.y + node.height)) + PADDING)
  );
  const initialZoom = Math.min(1, 820 / width);

  const children: SModelElement[] = [
    ...laneBounds.map((lane) => ({
      type: "node:dia-lane",
      id: lane.id,
      position: { x: lane.x, y: lane.y },
      size: { width: lane.width, height: lane.height },
      cssClasses: ["dia-lane", `dia-lane-tone-${lane.tone}`],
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
    ...data.edges.order.map((edgeId) => edgeToSprotty(data, edgeId, layoutById)),
    ...data.nodes.order.map((nodeId) => nodeToSprotty(data, nodeId, layoutById))
  ];

  return {
    source: data,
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

async function layoutNodesWithElk(data: ArchitectureMapData): Promise<LayoutNode[]> {
  try {
    const elk = new ElkConstructor();
    const graph: ElkNode = {
      id: "root",
      layoutOptions: {
        "elk.algorithm": "layered",
        "elk.direction": "RIGHT",
        "elk.edgeRouting": "ORTHOGONAL",
        "elk.layered.spacing.nodeNodeBetweenLayers": String(NODE_GAP_X),
        "elk.spacing.nodeNode": String(NODE_GAP_Y)
      },
      children: data.nodes.order.map((id) => ({ id, width: NODE_WIDTH, height: NODE_HEIGHT })),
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
    return layoutNodesByLane(data, elkPositions);
  } catch {
    return layoutNodesByLane(data, new Map());
  }
}

function layoutNodesByLane(data: ArchitectureMapData, elkXByNode: Map<string, number>): LayoutNode[] {
  const levelByNode = computeLevels(data);
  const laneY = new Map<string, number>();
  let cursorY = PADDING;

  for (const laneId of data.lanes.order) {
    const count = data.nodes.order.filter((nodeId) => data.nodes.byId[nodeId].lane === laneId).length;
    const laneHeight = laneHeightForCount(count);
    laneY.set(laneId, cursorY);
    cursorY += laneHeight + LANE_GAP;
  }

  const laneSlots = new Map<string, number>();
  const maxElkX = Math.max(...Array.from(elkXByNode.values()), 1);
  const levelWidth = NODE_WIDTH + NODE_GAP_X;

  return data.nodes.order.map((nodeId) => {
    const node = data.nodes.byId[nodeId];
    const slot = laneSlots.get(node.lane) ?? 0;
    laneSlots.set(node.lane, slot + 1);
    const normalizedElkX = elkXByNode.has(nodeId)
      ? (elkXByNode.get(nodeId)! / maxElkX) * Math.max(1, Math.max(...levelByNode.values()))
      : levelByNode.get(nodeId) ?? 0;

    return {
      id: nodeId,
      x: LANE_HEADER_WIDTH + PADDING + Math.max(levelByNode.get(nodeId) ?? 0, Math.round(normalizedElkX)) * levelWidth,
      y: (laneY.get(node.lane) ?? PADDING) + PADDING + slot * (NODE_HEIGHT + NODE_GAP_Y),
      width: NODE_WIDTH,
      height: NODE_HEIGHT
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

function computeLaneBounds(data: ArchitectureMapData, layoutById: Map<string, LayoutNode>) {
  const maxRight = Math.max(...Array.from(layoutById.values()).map((node) => node.x + node.width), 720);
  let y = PADDING;
  return data.lanes.order.map((laneId) => {
    const lane = data.lanes.byId[laneId];
    const count = data.nodes.order.filter((nodeId) => data.nodes.byId[nodeId].lane === laneId).length;
    const height = laneHeightForCount(count);
    const result = {
      id: `lane-${laneId}`,
      laneId,
      label: lane.label,
      detail: lane.detail,
      tone: lane.tone,
      x: PADDING,
      y,
      width: maxRight + PADDING - PADDING,
      height
    };
    y += height + LANE_GAP;
    return result;
  });
}

function computeGroupBounds(data: ArchitectureMapData, layoutById: Map<string, LayoutNode>) {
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
        x: minX - 18,
        y: minY - 38,
        width: maxX - minX + 36,
        height: maxY - minY + 56
      }
    ];
  });
}

function nodeToSprotty(data: ArchitectureMapData, nodeId: string, layoutById: Map<string, LayoutNode>): SModelElement {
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
      node.risk ? `dia-node-risk-${node.risk}` : "dia-node-risk-none"
    ],
    data: node
  } as SModelElement;
}

function edgeToSprotty(
  data: ArchitectureMapData,
  edgeId: string,
  layoutById: Map<string, LayoutNode>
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
      `dia-edge-criticality-${edge.criticality}`
    ],
    data: edge
  } as SModelElement;
}

function laneHeightForCount(count: number): number {
  return Math.max(168, PADDING * 2 + Math.max(1, count) * NODE_HEIGHT + Math.max(0, count - 1) * NODE_GAP_Y);
}
