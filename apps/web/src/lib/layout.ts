import dagre from "@dagrejs/dagre";
import type { AutoLayoutMode, DiagramEdge, DiagramNode } from "../types";

interface AutoLayoutResult {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

interface LayoutGraphSettings {
  align: "UL" | "UR" | "DL" | "DR";
  acyclicer: "greedy";
  ranker: "network-simplex" | "tight-tree" | "longest-path";
  nodesep: number;
  ranksep: number;
  edgesep: number;
  trunkWeight: number;
  trunkMinlen: number;
  defaultWeight: number;
  defaultMinlen: number;
}

function getLayoutGraphSettings(mode: AutoLayoutMode): LayoutGraphSettings {
  if (mode === "compact") {
    return {
      align: "UL",
      acyclicer: "greedy",
      ranker: "tight-tree",
      nodesep: 76,
      ranksep: 126,
      edgesep: 24,
      trunkWeight: 2,
      trunkMinlen: 1,
      defaultWeight: 1,
      defaultMinlen: 1,
    };
  }

  return {
    align: "UL",
    acyclicer: "greedy",
    ranker: "network-simplex",
    nodesep: 110,
    ranksep: 180,
    edgesep: 46,
    trunkWeight: 3,
    trunkMinlen: 2,
    defaultWeight: 1,
    defaultMinlen: 1,
  };
}

function getNodeCenterY(node: DiagramNode) {
  const height = typeof node.height === "number" ? node.height : 108;
  return node.position.y + height / 2;
}

function toPortHandle(prefix: "in" | "out", index: number) {
  return `${prefix}-${index + 1}`;
}

function assignEdgeHandles(nodes: DiagramNode[], edges: DiagramEdge[]) {
  const nodeById = new Map(nodes.map((node) => [node.id, node] as const));
  const incomingByNode = new Map<string, DiagramEdge[]>();
  const outgoingByNode = new Map<string, DiagramEdge[]>();

  for (const edge of edges) {
    const incoming = incomingByNode.get(edge.target) ?? [];
    incoming.push(edge);
    incomingByNode.set(edge.target, incoming);

    const outgoing = outgoingByNode.get(edge.source) ?? [];
    outgoing.push(edge);
    outgoingByNode.set(edge.source, outgoing);
  }

  const sourceHandleByEdgeId = new Map<string, string | undefined>();
  const targetHandleByEdgeId = new Map<string, string | undefined>();

  for (const [nodeId, outgoingEdges] of outgoingByNode.entries()) {
    const node = nodeById.get(nodeId);
    if (!node || node.type === "groupNode") {
      continue;
    }

    const outputPorts = Math.max(0, Math.min(64, Math.round(node.data.outputPorts ?? 1)));
    if (outputPorts <= 0) {
      continue;
    }

    const sorted = [...outgoingEdges].sort((left, right) => {
      const leftTarget = nodeById.get(left.target);
      const rightTarget = nodeById.get(right.target);
      return (leftTarget ? getNodeCenterY(leftTarget) : 0) - (rightTarget ? getNodeCenterY(rightTarget) : 0);
    });

    sorted.forEach((edge, index) => {
      const portIndex = index % outputPorts;
      sourceHandleByEdgeId.set(edge.id, toPortHandle("out", portIndex));
    });
  }

  for (const [nodeId, incomingEdges] of incomingByNode.entries()) {
    const node = nodeById.get(nodeId);
    if (!node || node.type === "groupNode") {
      continue;
    }

    const inputPorts = Math.max(0, Math.min(64, Math.round(node.data.inputPorts ?? 1)));
    if (inputPorts <= 0) {
      continue;
    }

    const sorted = [...incomingEdges].sort((left, right) => {
      const leftSource = nodeById.get(left.source);
      const rightSource = nodeById.get(right.source);
      return (leftSource ? getNodeCenterY(leftSource) : 0) - (rightSource ? getNodeCenterY(rightSource) : 0);
    });

    sorted.forEach((edge, index) => {
      const portIndex = index % inputPorts;
      targetHandleByEdgeId.set(edge.id, toPortHandle("in", portIndex));
    });
  }

  return edges.map((edge) => ({
    ...edge,
    sourceHandle: sourceHandleByEdgeId.get(edge.id) ?? edge.sourceHandle ?? undefined,
    targetHandle: targetHandleByEdgeId.get(edge.id) ?? edge.targetHandle ?? undefined,
  }));
}

export function autoLayout(
  nodes: DiagramNode[],
  edges: DiagramEdge[],
  mode: AutoLayoutMode = "minimalCrossing",
): AutoLayoutResult {
  const settings = getLayoutGraphSettings(mode);
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({
    rankdir: "LR",
    align: settings.align,
    acyclicer: settings.acyclicer,
    ranker: settings.ranker,
    nodesep: settings.nodesep,
    ranksep: settings.ranksep,
    edgesep: settings.edgesep,
  });

  nodes.forEach((node) => {
    graph.setNode(node.id, {
      width: typeof node.width === "number" ? node.width : node.type === "groupNode" ? 320 : 220,
      height: typeof node.height === "number" ? node.height : node.type === "groupNode" ? 220 : 108,
    });
  });

  edges.forEach((edge) => {
    const isTrunk = edge.data?.mode === "trunk" || edge.data?.mode === "uplink";
    graph.setEdge(edge.source, edge.target, {
      weight: isTrunk ? settings.trunkWeight : settings.defaultWeight,
      minlen: isTrunk ? settings.trunkMinlen : settings.defaultMinlen,
    });
  });

  dagre.layout(graph);

  const layoutedNodes = nodes.map((node) => {
    const layout = graph.node(node.id);
    if (!layout) {
      return node;
    }

    return {
      ...node,
      position: {
        x: layout.x - layout.width / 2,
        y: layout.y - layout.height / 2,
      },
    };
  });

  const layoutedEdges = assignEdgeHandles(layoutedNodes, edges);

  return {
    nodes: layoutedNodes,
    edges: layoutedEdges,
  };
}
