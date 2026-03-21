import dagre from "@dagrejs/dagre";
import type { DiagramEdge, DiagramNode } from "../types";

export function autoLayout(nodes: DiagramNode[], edges: DiagramEdge[]) {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({
    rankdir: "LR",
    nodesep: 60,
    ranksep: 90,
  });

  nodes.forEach((node) => {
    graph.setNode(node.id, {
      width: typeof node.width === "number" ? node.width : node.type === "groupNode" ? 320 : 220,
      height: typeof node.height === "number" ? node.height : node.type === "groupNode" ? 220 : 108,
    });
  });

  edges.forEach((edge) => {
    graph.setEdge(edge.source, edge.target);
  });

  dagre.layout(graph);

  return nodes.map((node) => {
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
}

