import type { Edge, Node, Viewport } from "@xyflow/react";

export type DeviceStatus = "active" | "inactive" | "warning" | "unknown";
export type ThemeMode = "light" | "dark";
export type SidebarTab = "library" | "scanner" | "projects";
export type ExportKind = "png" | "svg" | "pdf" | "json";

export type IconReference =
  | { kind: "preset"; value: string }
  | { kind: "custom"; value: string; dataUrl: string; mimeType: string };

export interface DeviceCredentials {
  username?: string;
  password?: string;
}

export interface RuntimeStatus {
  source?: string;
  lastSeen?: string;
  reachable?: boolean;
}

export interface DiagramNodeData extends Record<string, unknown> {
  label: string;
  deviceType: string;
  brand?: string;
  model?: string;
  location?: string;
  ipAddress?: string;
  macAddress?: string;
  operatingSystem?: string;
  firmwareVersion?: string;
  credentials?: DeviceCredentials;
  status: DeviceStatus;
  notes?: string;
  fillColor: string;
  accentColor: string;
  icon: IconReference;
  showLabel: boolean;
  groupTag?: string;
  subnet?: string;
  runtime?: RuntimeStatus;
}

export type DiagramNode = Node<DiagramNodeData, "deviceNode" | "groupNode">;
export type DiagramEdge = Edge;

export interface CustomIconAsset {
  id: string;
  name: string;
  dataUrl: string;
  mimeType: string;
}

export interface DiagramDocument {
  metadata: {
    name: string;
    description?: string;
    theme: ThemeMode;
    showGrid: boolean;
    snapToGrid: boolean;
    lastSavedAt?: string;
  };
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  viewport: Viewport;
  customIcons: CustomIconAsset[];
}

export interface SavedProject {
  id: string;
  name: string;
  description: string;
  document: DiagramDocument;
  createdAt: string;
  updatedAt: string;
}

export interface ScanDevice {
  id: string;
  ipAddress: string;
  hostname?: string;
  macAddress?: string;
  vendorHint?: string;
  typeHint?: string;
  discoverySources: string[];
  lastSeen: string;
  reachable: boolean;
}

export interface NetworkInterfaceSuggestion {
  name: string;
  address: string;
  netmask: string;
  cidr: string;
  kind?: "physical" | "virtual";
  isRecommended?: boolean;
  score?: number;
}

export interface ScanOptions {
  cidr: string;
  timeoutMs: number;
  includeMdns: boolean;
  maxHosts: number;
}

export interface FlashMessage {
  tone: "info" | "success" | "warning" | "error";
  text: string;
}
