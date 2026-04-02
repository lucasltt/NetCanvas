import type { Edge, Node, Viewport } from "@xyflow/react";

export type DeviceStatus = "active" | "inactive" | "warning" | "unknown";
export type ThemeMode = "light" | "dark";
export type AutoLayoutMode = "minimalCrossing" | "compact";
export type SidebarTab = "library" | "scanner" | "insights" | "projects" | "catalog";
export type ExportKind = "png" | "svg" | "pdf" | "json";
export type LinkType = "ethernet" | "fiber" | "wifi" | "vpn" | "serial" | "power";
export type LinkMode = "access" | "trunk" | "uplink" | "lan" | "wan";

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
  matchedBy?: "ip" | "mac";
  profileConfidence?: number;
  services?: string[];
  openPorts?: number[];
}

export interface DeviceProfile {
  key: string;
  label: string;
  description: string;
  icon: string;
  fillColor: string;
  accentColor: string;
  brandSuggestions: string[];
  modelSuggestions: string[];
  brandModels?: Record<string, string[]>;
  inputPorts?: number;
  outputPorts?: number;
  nodeType?: "deviceNode" | "groupNode";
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
  inputPorts?: number;
  outputPorts?: number;
  deviceTypeLabel?: string;
  groupTag?: string;
  subnet?: string;
  runtime?: RuntimeStatus;
  connectsViaWifi?: boolean;
  actsAsAccessPoint?: boolean;
  wifiLinked?: boolean;
}

export type DiagramNode = Node<DiagramNodeData, "deviceNode" | "groupNode">;

export interface DiagramEdgeData extends Record<string, unknown> {
  label?: string;
  sourcePort?: string;
  targetPort?: string;
  linkType: LinkType;
  cableType?: string;
  speed?: string;
  poe?: boolean;
  mode?: LinkMode;
  notes?: string;
  color?: string;
  animated?: boolean;
}

export type DiagramEdge = Edge<DiagramEdgeData>;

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
    showLegend: boolean;
    autoLayoutMode: AutoLayoutMode;
    lastSavedAt?: string;
  };
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  viewport: Viewport;
  customIcons: CustomIconAsset[];
  customDeviceProfiles: DeviceProfile[];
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
  profileConfidence?: number;
  profileSummary?: string;
  suggestedLabel?: string;
  openPorts?: number[];
  serviceHints?: string[];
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

export interface SearchFilters {
  query: string;
  deviceType: string;
  status: DeviceStatus | "all";
  location: string;
  brand: string;
}

export interface MonitorSettings {
  enabled: boolean;
  intervalSec: number;
  syncIpByMac: boolean;
  lastRunAt?: string;
}

export interface DiagramSummaryMetric {
  key: string;
  label: string;
  count: number;
}

export interface DiagramSummary {
  totalNodes: number;
  matchedNodes: number;
  activeNodes: number;
  offlineNodes: number;
  warningNodes: number;
  withIpAddress: number;
  withoutLocation: number;
  groups: number;
  byType: DiagramSummaryMetric[];
}

export interface LocalVersionSnapshot {
  id: string;
  savedAt: string;
  label: string;
  document: DiagramDocument;
}

export interface FlashMessage {
  tone: "info" | "success" | "warning" | "error";
  text: string;
}
