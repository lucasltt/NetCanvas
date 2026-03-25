import { findCatalogEntry, type DeviceCatalogEntry } from "./deviceCatalog";
import type { DiagramNode, DiagramSummary, SearchFilters } from "../types";

function normalize(value?: string) {
  return (value ?? "").trim().toLowerCase();
}

export function getEffectiveStatus(node: DiagramNode) {
  if (node.data.runtime?.reachable === true) {
    return "active";
  }

  if (node.data.runtime?.reachable === false) {
    return "warning";
  }

  return node.data.status;
}

export function hasActiveFilters(filters: SearchFilters) {
  return Boolean(
    filters.query.trim() ||
      filters.deviceType ||
      filters.status !== "all" ||
      filters.location.trim() ||
      filters.brand.trim(),
  );
}

export function matchesNodeFilters(
  node: DiagramNode,
  filters: SearchFilters,
  catalogEntries: DeviceCatalogEntry[] = [],
) {
  const query = normalize(filters.query);
  const queryHaystack = [
    node.data.label,
    node.data.ipAddress,
    node.data.macAddress,
    node.data.brand,
    node.data.model,
    node.data.location,
    node.data.notes,
    findCatalogEntry(node.data.deviceType, catalogEntries).label,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (query && !queryHaystack.includes(query)) {
    return false;
  }

  if (filters.deviceType && node.data.deviceType !== filters.deviceType) {
    return false;
  }

  if (filters.status !== "all" && getEffectiveStatus(node) !== filters.status) {
    return false;
  }

  if (normalize(filters.location) && normalize(node.data.location) !== normalize(filters.location)) {
    return false;
  }

  if (normalize(filters.brand) && !normalize(node.data.brand).includes(normalize(filters.brand))) {
    return false;
  }

  return true;
}

export function summarizeDiagram(
  nodes: DiagramNode[],
  matchingNodeIds: Set<string>,
  catalogEntries: DeviceCatalogEntry[] = [],
): DiagramSummary {
  const byType = new Map<string, number>();
  let activeNodes = 0;
  let offlineNodes = 0;
  let warningNodes = 0;
  let withIpAddress = 0;
  let withoutLocation = 0;
  let groups = 0;

  for (const node of nodes) {
    byType.set(node.data.deviceType, (byType.get(node.data.deviceType) ?? 0) + 1);

    if (node.type === "groupNode") {
      groups += 1;
    }

    if (node.data.ipAddress) {
      withIpAddress += 1;
    }

    if (!node.data.location) {
      withoutLocation += 1;
    }

    const status = getEffectiveStatus(node);
    if (status === "active") {
      activeNodes += 1;
    } else if (status === "inactive") {
      offlineNodes += 1;
    } else if (status === "warning") {
      warningNodes += 1;
    }
  }

  return {
    totalNodes: nodes.length,
    matchedNodes: matchingNodeIds.size,
    activeNodes,
    offlineNodes,
    warningNodes,
    withIpAddress,
    withoutLocation,
    groups,
    byType: [...byType.entries()]
      .map(([key, count]) => ({
        key,
        label: findCatalogEntry(key, catalogEntries).label,
        count,
      }))
      .sort((left, right) => right.count - left.count)
      .slice(0, 8),
  };
}
