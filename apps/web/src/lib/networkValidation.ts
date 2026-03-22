import type { DiagramNode } from "../types";

export type ValidationTone = "error" | "warning";

export interface ValidationIssue {
  tone: ValidationTone;
  key: string;
  params?: Record<string, string | number>;
}

function trimValue(value?: string) {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}

export function normalizeMacAddress(value?: string) {
  const normalized = trimValue(value)?.replace(/[^a-fA-F0-9]/g, "").toUpperCase();
  if (!normalized || normalized.length !== 12 || /[^A-F0-9]/.test(normalized)) {
    return undefined;
  }

  return normalized.match(/.{1,2}/g)?.join(":");
}

export function isValidIpv4Address(value: string) {
  const parts = value.split(".");
  if (parts.length !== 4) {
    return false;
  }

  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) {
      return false;
    }

    const numeric = Number(part);
    if (!Number.isInteger(numeric) || numeric < 0 || numeric > 255) {
      return false;
    }

    return String(numeric) === part || /^0+$/.test(part);
  });
}

export function isValidCidr(value: string) {
  const [address, mask] = value.split("/");
  if (!address || mask === undefined || mask.includes("/")) {
    return false;
  }

  const numericMask = Number(mask);
  return (
    isValidIpv4Address(address) &&
    /^\d{1,2}$/.test(mask) &&
    Number.isInteger(numericMask) &&
    numericMask >= 0 &&
    numericMask <= 32
  );
}

function parseVlanId(value: string) {
  const match = value.trim().match(/^(?:vlan\s*)?(\d{1,4})$/i);
  if (!match) {
    return undefined;
  }

  return Number(match[1]);
}

function describeConflicts(matches: DiagramNode[]): {
  key: "single" | "many";
  params: Record<string, string | number>;
} {
  const firstLabel = matches[0]?.data.label || matches[0]?.id || "";
  if (matches.length <= 1) {
    return { key: "single", params: { name: firstLabel } };
  }

  return {
    key: "many",
    params: {
      name: firstLabel,
      count: matches.length,
    },
  };
}

function findIpConflicts(nodes: DiagramNode[], currentNodeId: string, ipAddress: string) {
  return nodes.filter(
    (node) => node.id !== currentNodeId && trimValue(node.data.ipAddress) === ipAddress,
  );
}

function findMacConflicts(nodes: DiagramNode[], currentNodeId: string, macAddress: string) {
  return nodes.filter((node) => {
    if (node.id === currentNodeId) {
      return false;
    }

    return normalizeMacAddress(node.data.macAddress) === macAddress;
  });
}

export function validateIpAddress(
  value: string | undefined,
  nodes: DiagramNode[],
  currentNodeId: string,
): ValidationIssue[] {
  const normalized = trimValue(value);
  if (!normalized) {
    return [] as ValidationIssue[];
  }

  if (!isValidIpv4Address(normalized)) {
    return [{ tone: "error", key: "validation.invalidIp" }];
  }

  const conflicts = findIpConflicts(nodes, currentNodeId, normalized);
  if (conflicts.length === 0) {
    return [] as ValidationIssue[];
  }

  const conflictInfo = describeConflicts(conflicts);
  return [
    {
      tone: "error",
      key:
        conflictInfo.key === "single"
          ? "validation.duplicateIpSingle"
          : "validation.duplicateIpMany",
      params: conflictInfo.params,
    },
  ];
}

export function validateMac(
  value: string | undefined,
  nodes: DiagramNode[],
  currentNodeId: string,
): ValidationIssue[] {
  const normalized = trimValue(value);
  if (!normalized) {
    return [] as ValidationIssue[];
  }

  const canonical = normalizeMacAddress(normalized);
  if (!canonical) {
    return [{ tone: "error", key: "validation.invalidMac" }];
  }

  const conflicts = findMacConflicts(nodes, currentNodeId, canonical);
  if (conflicts.length === 0) {
    return [] as ValidationIssue[];
  }

  const conflictInfo = describeConflicts(conflicts);
  return [
    {
      tone: "error",
      key:
        conflictInfo.key === "single"
          ? "validation.duplicateMacSingle"
          : "validation.duplicateMacMany",
      params: conflictInfo.params,
    },
  ];
}

export function validateSubnetOrVlan(value: string | undefined): ValidationIssue[] {
  const normalized = trimValue(value);
  if (!normalized) {
    return [] as ValidationIssue[];
  }

  if (normalized.includes("/")) {
    return isValidCidr(normalized)
      ? []
      : [{ tone: "error", key: "validation.invalidCidr" }];
  }

  const vlanId = parseVlanId(normalized);
  if (vlanId !== undefined) {
    return vlanId >= 1 && vlanId <= 4094
      ? []
      : [{ tone: "error", key: "validation.invalidVlan" }];
  }

  return [{ tone: "error", key: "validation.invalidSubnetOrVlan" }];
}

export function validateScannerCidr(value: string | undefined): ValidationIssue[] {
  const normalized = trimValue(value);
  if (!normalized) {
    return [{ tone: "error", key: "validation.invalidScannerCidr" }];
  }

  return isValidCidr(normalized)
    ? []
    : [{ tone: "error", key: "validation.invalidScannerCidr" }];
}
