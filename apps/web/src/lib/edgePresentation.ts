import type { DiagramEdge, DiagramEdgeData, LinkMode, LinkType } from "../types";

const linkTypeColors: Record<LinkType, string> = {
  ethernet: "#53d1b6",
  fiber: "#60a5fa",
  wifi: "#f4b740",
  vpn: "#fb923c",
  serial: "#a78bfa",
  power: "#f87171",
};

const linkTypeDefaults: Record<LinkType, { speed?: string; cableType?: string; animated?: boolean }> = {
  ethernet: { speed: "1 Gbps", cableType: "Cat6" },
  fiber: { speed: "10 Gbps", cableType: "Fibra OM4" },
  wifi: { speed: "Wi-Fi 6", cableType: "Sem fio", animated: true },
  vpn: { speed: "Túnel seguro", cableType: "Overlay", animated: true },
  serial: { speed: "115200 bps", cableType: "Serial" },
  power: { speed: "PoE", cableType: "Energia" },
};

const linkModeDefaults: Record<LinkMode, Partial<DiagramEdgeData>> = {
  access: {},
  trunk: { speed: "1 Gbps" },
  uplink: { speed: "10 Gbps" },
  lan: {},
  wan: {},
};

export function createDefaultEdgeData(partial?: Partial<DiagramEdgeData>): DiagramEdgeData {
  const linkType = partial?.linkType ?? "ethernet";
  const defaults = linkTypeDefaults[linkType];
  const modeDefaults = partial?.mode ? linkModeDefaults[partial.mode] : undefined;

  return {
    linkType,
    cableType: partial?.cableType ?? defaults.cableType,
    speed: partial?.speed ?? modeDefaults?.speed ?? defaults.speed,
    poe: partial?.poe ?? false,
    mode: partial?.mode ?? "lan",
    notes: partial?.notes ?? "",
    color: partial?.color ?? linkTypeColors[linkType],
    animated: partial?.animated ?? defaults.animated ?? false,
    sourcePort: partial?.sourcePort ?? "",
    targetPort: partial?.targetPort ?? "",
    label: partial?.label ?? "",
  };
}

function buildAutoLabel(data: DiagramEdgeData, fallbackLabel?: unknown) {
  const parts: string[] = [];

  if (data.sourcePort || data.targetPort) {
    parts.push(`${data.sourcePort || "origem"} <-> ${data.targetPort || "destino"}`);
  }

  if (data.speed) {
    parts.push(data.speed);
  }

  if (data.mode) {
    parts.push(data.mode.toUpperCase());
  }

  if (data.poe) {
    parts.push("PoE");
  }

  return parts.join(" | ") || (typeof fallbackLabel === "string" ? fallbackLabel : undefined) || "Link";
}

export function decorateEdge(edge: DiagramEdge): DiagramEdge {
  const data = createDefaultEdgeData(edge.data);
  const dashed = data.linkType === "wifi" || data.linkType === "vpn";
  const strokeWidth = data.mode === "trunk" || data.mode === "uplink" ? 2.6 : 2;

  return {
    ...edge,
    type: edge.type || "smoothstep",
    label: data.label?.trim() ? data.label.trim() : buildAutoLabel(data, edge.label),
    animated: data.animated,
    data,
    style: {
      ...(edge.style ?? {}),
      stroke: data.color || linkTypeColors[data.linkType],
      strokeWidth,
      strokeDasharray: dashed ? "8 5" : undefined,
    },
  };
}
