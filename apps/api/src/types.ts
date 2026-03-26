export type DeviceStatus = "active" | "inactive" | "warning" | "unknown";
export type ThemeMode = "light" | "dark";
export type LinkType = "ethernet" | "fiber" | "wifi" | "vpn" | "serial" | "power";
export type LinkMode = "access" | "trunk" | "uplink" | "lan" | "wan";

export type IconReference =
  | { kind: "preset"; value: string }
  | { kind: "custom"; value: string; dataUrl: string; mimeType: string };

export interface DeviceCredentials {
  username?: string;
  password?: string;
}

export interface DeviceRuntimeStatus {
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

export interface DiagramNodeData {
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
  groupTag?: string;
  subnet?: string;
  runtime?: DeviceRuntimeStatus;
  connectsViaWifi?: boolean;
  actsAsAccessPoint?: boolean;
}

export interface DiagramPosition {
  x: number;
  y: number;
}

export interface DiagramNode {
  id: string;
  type: string;
  position: DiagramPosition;
  width?: number;
  height?: number;
  selected?: boolean;
  data: DiagramNodeData;
}

export interface DiagramEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  label?: string;
  type?: string;
  animated?: boolean;
  style?: Record<string, unknown>;
  data?: DiagramEdgeData;
}

export interface DiagramEdgeData {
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

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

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
    lastSavedAt?: string;
  };
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  viewport: ViewportState;
  customIcons: CustomIconAsset[];
  customDeviceProfiles: DeviceProfile[];
}

export interface ProjectRecord {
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
