import "reflect-metadata";
import "sprotty/css/sprotty.css";
import {
  configureModelElement,
  configureViewerOptions,
  loadDefaultModules,
  LocalModelSource,
  PolylineEdgeView,
  RectangularNode,
  SEdgeImpl,
  SGraphImpl,
  SGraphView,
  TYPES,
  svg,
  type IView,
  type IViewArgs,
  type RenderingContext
} from "sprotty";
import type { Point, SGraph, SModelElement } from "sprotty-protocol";
import { Container, ContainerModule, injectable } from "inversify";

interface ArchitectureMapBundle {
  source: ArchitectureMapSource;
  displayMode?: "architecture" | "workflow";
  sprottyModel: SGraph;
  canvas: {
    width: number;
    height: number;
  };
}

interface ArchitectureMapSource {
  lanes: KeyedCollection<ArchitectureLane>;
  nodes: KeyedCollection<ArchitectureNode>;
  edges: KeyedCollection<ArchitectureEdge>;
  views: KeyedCollection<ArchitectureView>;
}

interface KeyedCollection<T> {
  order: string[];
  byId: Record<string, T>;
}

interface ArchitectureLane {
  id: string;
  label: string;
  detail?: string;
  tone: string;
}

interface ArchitectureNode {
  id: string;
  label: string;
  lane: string;
  kind: string;
  workflowKind?: string;
  stepNumber?: number;
  summary?: string;
  detail?: string;
  status: string;
  risk?: string;
  owner?: string;
  sourceRefs: string[];
}

interface ArchitectureEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  workflowKind?: string;
  condition?: string;
  kind: string;
  outcome: string;
  criticality: string;
  sourceRefs: string[];
}

interface ArchitectureView {
  id: string;
  label: string;
  description?: string;
  includeNodeIds?: string[];
  includeEdgeIds?: string[];
  emphasizeNodeIds: string[];
  emphasizeEdgeIds: string[];
}

interface DiaModelElement extends SModelElement {
  data?: ArchitectureNode | ArchitectureEdge | ArchitectureLane | Record<string, unknown>;
  position?: { x: number; y: number };
  size?: { width: number; height: number };
}

interface MountedMap {
  root: HTMLElement;
  bundle: ArchitectureMapBundle;
  modelSource: LocalModelSource;
  inspector: HTMLElement | null;
}

const mounted = new WeakSet<Element>();

function mountAllArchitectureMaps(): void {
  document.querySelectorAll<HTMLElement>(".architecture-map[data-renderer='sprotty']").forEach((root) => {
    if (mounted.has(root)) {
      return;
    }
    mounted.add(root);
    mountArchitectureMap(root);
  });
}

function mountArchitectureMap(root: HTMLElement): void {
  const dataScript = root.querySelector<HTMLScriptElement>("script[data-dia-architecture-map]");
  const baseDiv = root.querySelector<HTMLElement>(".architecture-map__canvas");
  if (!dataScript || !baseDiv?.id) {
    return;
  }

  const bundle = JSON.parse(dataScript.textContent ?? "{}") as ArchitectureMapBundle;
  const container = new Container();
  loadDefaultModules(container);
  container.bind(TYPES.ModelSource).to(LocalModelSource).inSingletonScope();
  container.load(createDiaDiagramModule(baseDiv.id));

  const modelSource = container.get<LocalModelSource>(TYPES.ModelSource);
  const firstViewId = bundle.source.views.order[0] ?? "default";
  const mountedMap: MountedMap = {
    root,
    bundle,
    modelSource,
    inspector: root.querySelector<HTMLElement>("[data-dia-inspector]")
  };

  void modelSource.setModel(applyView(bundle.sprottyModel, bundle.source.views.byId[firstViewId]));
  bindViewControls(mountedMap, firstViewId);
  bindInspector(root, mountedMap);
}

function createDiaDiagramModule(baseDiv: string): ContainerModule {
  return new ContainerModule((bind, _unbind, isBound, rebind) => {
    configureViewerOptions({ bind, isBound, rebind }, {
      baseDiv,
      hiddenDiv: `${baseDiv}-hidden`,
      popupDiv: `${baseDiv}-popup`,
      needsClientLayout: false,
      needsServerLayout: false
    });
    configureModelElement({ bind, isBound }, "graph", SGraphImpl, SGraphView);
    configureModelElement({ bind, isBound }, "node:dia", RectangularNode, DiaNodeView);
    configureModelElement({ bind, isBound }, "node:dia-lane", RectangularNode, DiaLaneView);
    configureModelElement({ bind, isBound }, "node:dia-group", RectangularNode, DiaGroupView);
    configureModelElement({ bind, isBound }, "edge:dia", SEdgeImpl, DiaEdgeView);
  });
}

function bindViewControls(map: MountedMap, activeViewId: string): void {
  const buttons = Array.from(map.root.querySelectorAll<HTMLButtonElement>("[data-dia-view]"));
  for (const button of buttons) {
    button.setAttribute("aria-pressed", button.dataset.diaView === activeViewId ? "true" : "false");
    button.addEventListener("click", () => {
      const viewId = button.dataset.diaView;
      if (!viewId) {
        return;
      }
      const view = map.bundle.source.views.byId[viewId];
      for (const item of buttons) {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      }
      void map.modelSource.setModel(applyView(map.bundle.sprottyModel, view));
      renderViewInspector(map, view);
    });
  }
}

function bindInspector(root: HTMLElement, map: MountedMap): void {
  root.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-dia-element-id]") : null;
    if (!target) {
      return;
    }
    const id = target.getAttribute("data-dia-element-id");
    if (!id) {
      return;
    }
    const node = map.bundle.source.nodes.byId[id];
    if (node) {
      renderNodeInspector(map, node);
      return;
    }
    const edge = map.bundle.source.edges.byId[id];
    if (edge) {
      renderEdgeInspector(map, edge);
    }
  });
}

function applyView(model: SGraph, view?: ArchitectureView): SGraph {
  if (!view) {
    return structuredClone(model);
  }

  const includeNodes = view.includeNodeIds ? new Set(view.includeNodeIds) : undefined;
  const includeEdges = view.includeEdgeIds ? new Set(view.includeEdgeIds) : undefined;
  const emphasizedNodes = new Set(view.emphasizeNodeIds);
  const emphasizedEdges = new Set(view.emphasizeEdgeIds);
  const next = structuredClone(model);

  next.children = (next.children ?? []).map((child) => {
    const classes = new Set(child.cssClasses ?? []);
    const isNode = child.type === "node:dia";
    const isEdge = child.type === "edge:dia";
    const isIncluded =
      (isNode && (!includeNodes || includeNodes.has(child.id))) ||
      (isEdge && (!includeEdges || includeEdges.has(child.id))) ||
      (!isNode && !isEdge);
    const isEmphasized = emphasizedNodes.has(child.id) || emphasizedEdges.has(child.id);

    classes.delete("dia-muted");
    classes.delete("dia-emphasized");
    if (!isIncluded) {
      classes.add("dia-muted");
    }
    if (isEmphasized) {
      classes.add("dia-emphasized");
    }

    return { ...child, cssClasses: Array.from(classes) };
  });

  return next;
}

function renderViewInspector(map: MountedMap, view: ArchitectureView): void {
  if (!map.inspector) {
    return;
  }
  map.inspector.innerHTML = `
    <p>Map view</p>
    <h4>${escapeHtml(view.label)}</h4>
    <span>${escapeHtml(view.description ?? "This lens highlights a decision-relevant subset of the architecture.")}</span>
  `;
}

function renderNodeInspector(map: MountedMap, node: ArchitectureNode): void {
  if (!map.inspector) {
    return;
  }
  map.inspector.innerHTML = `
    <p>${escapeHtml(node.workflowKind ?? node.kind)}</p>
    <h4>${escapeHtml(node.label)}</h4>
    <span>${escapeHtml(node.detail ?? node.summary ?? "No detail provided.")}</span>
    <ul>
      <li>Status: ${escapeHtml(node.status)}</li>
      ${node.risk ? `<li>Risk: ${escapeHtml(node.risk)}</li>` : ""}
      ${node.owner ? `<li>Owner: ${escapeHtml(node.owner)}</li>` : ""}
      ${node.sourceRefs.length > 0 ? `<li>Sources: ${escapeHtml(node.sourceRefs.join(", "))}</li>` : ""}
    </ul>
  `;
}

function renderEdgeInspector(map: MountedMap, edge: ArchitectureEdge): void {
  if (!map.inspector) {
    return;
  }
  map.inspector.innerHTML = `
    <p>${escapeHtml(edge.workflowKind ?? edge.kind)}</p>
    <h4>${escapeHtml(edge.label ?? edge.condition ?? `${edge.from} to ${edge.to}`)}</h4>
    <span>${escapeHtml(edge.condition ? `Condition: ${edge.condition}` : `${edge.from} -> ${edge.to}`)}</span>
    <ul>
      <li>Outcome: ${escapeHtml(edge.outcome)}</li>
      <li>Criticality: ${escapeHtml(edge.criticality)}</li>
      ${edge.sourceRefs.length > 0 ? `<li>Sources: ${escapeHtml(edge.sourceRefs.join(", "))}</li>` : ""}
    </ul>
  `;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

@injectable()
class DiaNodeView implements IView {
  render(model: Readonly<SModelElement>, context: RenderingContext) {
    const element = model as Readonly<DiaModelElement>;
    const node = element.data as ArchitectureNode | undefined;
    if (!element.size) {
      return undefined;
    }
    if (hasClass(element, "dia-node-display-workflow")) {
      return renderWorkflowNode(model, element, node, context);
    }
    const risk = node?.risk ? `Risk ${node.risk}` : node?.status;
    return svg(
      "g",
      { attrs: { "data-dia-element-id": model.id, role: "button", tabindex: "0" } },
      svg("rect", {
        attrs: { x: 0, y: 0, width: element.size.width, height: element.size.height, rx: 8 }
      }),
      svg("text", { attrs: { x: 14, y: 25, class: "dia-node-kind" } }, node?.kind ?? "node"),
      svg("text", { attrs: { x: 14, y: 52, class: "dia-node-title" } }, trimLabel(node?.label ?? model.id, 25)),
      svg("text", { attrs: { x: 14, y: 78, class: "dia-node-detail" } }, trimLabel(node?.detail ?? "", 33)),
      risk ? svg("text", { attrs: { x: 14, y: 96, class: "dia-node-risk" } }, risk) : undefined,
      ...context.renderChildren(model as any)
    );
  }
}

function renderWorkflowNode(
  model: Readonly<SModelElement>,
  element: Readonly<DiaModelElement>,
  node: ArchitectureNode | undefined,
  context: RenderingContext
) {
  if (!element.size) {
    return undefined;
  }
  const workflowKind = node?.workflowKind ?? node?.kind ?? "process";
  const width = element.size.width;
  const height = element.size.height;
  const stepNumber = node?.stepNumber ? String(node.stepNumber) : "";
  const status = node?.status === "danger" || node?.status === "warning" ? "!" : node?.status === "success" ? "OK" : "";

  return svg(
    "g",
    { attrs: { "data-dia-element-id": model.id, role: "button", tabindex: "0" } },
    renderWorkflowShape(workflowKind, width, height),
    svg("circle", { attrs: { cx: 21, cy: 20, r: 12, class: "dia-workflow-badge" } }),
    svg("text", { attrs: { x: 21, y: 24, class: "dia-workflow-badge-text" } }, stepNumber),
    svg("text", { attrs: { x: 21, y: 55, class: "dia-workflow-symbol" } }, workflowSymbol(workflowKind)),
    svg("text", { attrs: { x: 48, y: 33, class: "dia-node-title dia-workflow-title" } }, trimLabel(node?.label ?? model.id, 22)),
    svg("text", { attrs: { x: 48, y: 54, class: "dia-node-kind dia-workflow-kind" } }, workflowKind),
    status
      ? svg("text", { attrs: { x: width - 18, y: 23, class: "dia-workflow-status" } }, status)
      : undefined,
    ...context.renderChildren(model as any)
  );
}

function renderWorkflowShape(kind: string, width: number, height: number) {
  if (kind === "decision") {
    return svg("path", {
      attrs: {
        d: `M ${width / 2} 4 L ${width - 8} ${height / 2} L ${width / 2} ${height - 4} L 8 ${height / 2} Z`,
        class: "dia-workflow-shape dia-workflow-shape-decision"
      }
    });
  }

  if (kind === "datastore") {
    return svg(
      "g",
      {},
      svg("rect", {
        attrs: { x: 6, y: 10, width: width - 12, height: height - 18, rx: 10, class: "dia-workflow-shape" }
      }),
      svg("ellipse", {
        attrs: { cx: width / 2, cy: 14, rx: width / 2 - 12, ry: 8, class: "dia-workflow-datastore-cap" }
      }),
      svg("path", {
        attrs: {
          d: `M 12 ${height - 12} C ${width / 3} ${height - 2}, ${(width / 3) * 2} ${height - 2}, ${width - 12} ${height - 12}`,
          class: "dia-workflow-datastore-base"
        }
      })
    );
  }

  if (kind === "failure") {
    return svg("path", {
      attrs: {
        d: `M 22 6 L ${width - 22} 6 L ${width - 6} 22 L ${width - 6} ${height - 22} L ${width - 22} ${height - 6} L 22 ${height - 6} L 6 ${height - 22} L 6 22 Z`,
        class: "dia-workflow-shape dia-workflow-shape-failure"
      }
    });
  }

  const radius = kind === "start" || kind === "end" ? height / 2 - 4 : 12;
  return svg("rect", {
    attrs: { x: 6, y: 6, width: width - 12, height: height - 12, rx: radius, class: "dia-workflow-shape" }
  });
}

function workflowSymbol(kind: string): string {
  switch (kind) {
    case "start":
      return "S";
    case "end":
      return "E";
    case "decision":
      return "?";
    case "datastore":
      return "DB";
    case "external":
      return "EXT";
    case "human":
      return "H";
    case "io":
      return "IO";
    case "write":
      return "W";
    case "failure":
      return "X";
    default:
      return "P";
  }
}

@injectable()
class DiaLaneView implements IView {
  render(model: Readonly<SModelElement>) {
    const element = model as Readonly<DiaModelElement>;
    const lane = element.data as ArchitectureLane | undefined;
    if (!element.size) {
      return undefined;
    }
    return svg(
      "g",
      { attrs: { "data-dia-lane-id": lane?.id ?? model.id } },
      svg("rect", {
        attrs: { x: 0, y: 0, width: element.size.width, height: element.size.height, rx: 8 }
      }),
      svg("text", { attrs: { x: 14, y: 28, class: "dia-lane-title" } }, lane?.label ?? model.id),
      hasClass(element, "dia-lane-display-workflow")
        ? undefined
        : svg("text", { attrs: { x: 14, y: 50, class: "dia-lane-detail" } }, trimLabel(lane?.detail ?? "", 24))
    );
  }
}

@injectable()
class DiaGroupView implements IView {
  render(model: Readonly<SModelElement>) {
    const element = model as Readonly<DiaModelElement>;
    const group = element.data as { label?: string } | undefined;
    if (!element.size) {
      return undefined;
    }
    return svg(
      "g",
      {},
      svg("rect", {
        attrs: { x: 0, y: 0, width: element.size.width, height: element.size.height, rx: 10 }
      }),
      svg("text", { attrs: { x: 12, y: 22, class: "dia-group-title" } }, group?.label ?? model.id)
    );
  }
}

@injectable()
class DiaEdgeView extends PolylineEdgeView implements IView<IViewArgs> {
  override render(edge: Readonly<SEdgeImpl & DiaModelElement>, _context: RenderingContext, args?: IViewArgs) {
    const route = this.edgeRouterRegistry.route(edge, args);
    if (route.length === 0) {
      return undefined;
    }
    const edgeData = edge.data as ArchitectureEdge | undefined;
    const midpoint = route[Math.floor(route.length / 2)];
    return svg(
      "g",
      { attrs: { "data-dia-element-id": edge.id }, class: { "sprotty-edge": true } },
      svg(
        "defs",
        {},
        svg(
          "marker",
          {
            attrs: {
              id: `${edge.id}-arrow`,
              viewBox: "0 0 10 10",
              refX: "8",
              refY: "5",
              markerWidth: "6",
              markerHeight: "6",
              orient: "auto-start-reverse"
            }
          },
          svg("path", { attrs: { d: "M 0 0 L 10 5 L 0 10 z", class: "dia-edge-arrow" } })
        )
      ),
      this.renderLine(edge, route),
      edgeData?.label
        ? svg(
            "text",
            { attrs: { x: midpoint.x + 8, y: midpoint.y - 8, class: "dia-edge-label" } },
            trimLabel(edgeData.label, 28)
          )
        : undefined
    );
  }

  protected override renderLine(edge: SEdgeImpl, segments: Point[]) {
    const [firstPoint, ...rest] = segments;
    const path = [`M ${firstPoint.x},${firstPoint.y}`, ...rest.map((point) => `L ${point.x},${point.y}`)].join(" ");
    return svg("path", { attrs: { d: path, "marker-end": `url(#${edge.id}-arrow)` } });
  }
}

function trimLabel(value: string, length: number): string {
  if (value.length <= length) {
    return value;
  }
  return `${value.slice(0, length - 1)}...`;
}

function hasClass(element: Readonly<DiaModelElement>, className: string): boolean {
  return (element.cssClasses ?? []).includes(className);
}

document.addEventListener("DOMContentLoaded", mountAllArchitectureMaps);
mountAllArchitectureMaps();
