import type { DiagramDocument, DiagramNode, DiagramNodeData, ScanDevice } from "../types";
import { createId } from "./ids";

export interface DeviceCatalogEntry {
  key: string;
  label: string;
  description: string;
  icon: string;
  fillColor: string;
  accentColor: string;
  brandSuggestions: string[];
  modelSuggestions: string[];
  nodeType?: "deviceNode" | "groupNode";
}

export const locationSuggestions = [
  "Escritório",
  "Sala",
  "Quarto",
  "Cozinha",
  "Garagem",
  "Corredor",
  "Jardim",
  "Varanda",
  "Rack principal",
  "Recepção",
  "Sala de reunião",
  "Depósito",
];

const DEFAULT_DEVICE_NODE_WIDTH = 300;
const DEFAULT_DEVICE_NODE_HEIGHT = 76;
const DEFAULT_GROUP_NODE_WIDTH = 320;
const DEFAULT_GROUP_NODE_HEIGHT = 220;

export const deviceCatalog: DeviceCatalogEntry[] = [
  {
    key: "modem",
    label: "Modem",
    description: "Ponto de entrada do provedor",
    icon: "modem",
    fillColor: "#332516",
    accentColor: "#f4b740",
    brandSuggestions: ["Intelbras", "TP-Link", "Arris", "ZTE", "Huawei", "Nokia"],
    modelSuggestions: ["CM550", "TD-8816", "TG2492", "ZXHN H298A", "HG8145X6", "G-140W-H"],
  },
  {
    key: "router",
    label: "Roteador",
    description: "Gateway, NAT e DHCP",
    icon: "router",
    fillColor: "#12283e",
    accentColor: "#53d1b6",
    brandSuggestions: ["MikroTik", "Ubiquiti", "TP-Link", "ASUS", "Cisco", "Intelbras", "Mercusys"],
    modelSuggestions: ["hAP ax3", "ER605", "UniFi Dream Router", "RT-AX58U", "RV340", "Action RG 1200", "MR70X"],
  },
  {
    key: "switch",
    label: "Switch",
    description: "Distribuição de portas e VLANs",
    icon: "switch",
    fillColor: "#18293b",
    accentColor: "#7dd3fc",
    brandSuggestions: ["TP-Link", "Cisco", "MikroTik", "Ubiquiti", "Aruba", "Intelbras"],
    modelSuggestions: ["TL-SG2210MP", "CBS250-24P-4G", "CRS326-24G-2S+", "USW-24-PoE", "1930 24G", "SG 2404 MR"],
  },
  {
    key: "computer",
    label: "Desktop",
    description: "Estações fixas e workstations",
    icon: "computer",
    fillColor: "#1e2434",
    accentColor: "#60a5fa",
    brandSuggestions: ["Dell", "HP", "Lenovo", "Custom", "Apple", "Acer"],
    modelSuggestions: ["OptiPlex 7010", "EliteDesk 800 G9", "ThinkCentre M90s", "Workstation Ryzen", "Mac mini M4", "Veriton X"],
  },
  {
    key: "notebook",
    label: "Notebook",
    description: "Clientes móveis",
    icon: "notebook",
    fillColor: "#1f2430",
    accentColor: "#86efac",
    brandSuggestions: ["Dell", "Lenovo", "Apple", "ASUS", "Acer", "Samsung"],
    modelSuggestions: ["Latitude 5440", "ThinkPad T14", "MacBook Air M3", "Zenbook 14", "Aspire 5", "Galaxy Book4"],
  },
  {
    key: "server",
    label: "Servidor",
    description: "Serviços locais e hosts críticos",
    icon: "server",
    fillColor: "#202332",
    accentColor: "#f87171",
    brandSuggestions: ["Dell EMC", "HPE", "Lenovo", "Supermicro", "QNAP", "Synology"],
    modelSuggestions: ["PowerEdge T150", "ProLiant ML30 Gen11", "ThinkSystem ST50", "SuperServer 5019", "TS-464", "DS923+"],
  },
  {
    key: "vm",
    label: "VM",
    description: "Máquinas virtuais e containers",
    icon: "vm",
    fillColor: "#212034",
    accentColor: "#c084fc",
    brandSuggestions: ["VMware", "Proxmox", "Microsoft", "Canonical", "Red Hat", "TrueNAS"],
    modelSuggestions: ["Ubuntu Server 24.04", "Windows Server 2022", "Debian 12", "OPNsense VM", "Rocky Linux 9", "TrueNAS SCALE VM"],
  },
  {
    key: "raspberrypi",
    label: "Raspberry Pi",
    description: "Automação, edge e serviços leves",
    icon: "raspberrypi",
    fillColor: "#243021",
    accentColor: "#84cc16",
    brandSuggestions: ["Raspberry Pi", "Seeed Studio", "Freenove", "Argon40", "Geekworm", "Pimoroni"],
    modelSuggestions: ["Raspberry Pi 5 8GB", "Raspberry Pi 4 4GB", "Compute Module 4", "Raspberry Pi Zero 2 W", "Raspberry Pi 400", "Raspberry Pi 5 4GB"],
  },
  {
    key: "wifi",
    label: "Wi-Fi",
    description: "APs, celulares, tablets e IoT",
    icon: "wifi",
    fillColor: "#162c2e",
    accentColor: "#facc15",
    brandSuggestions: ["Ubiquiti", "TP-Link", "Aruba", "Intelbras", "Cisco", "MikroTik"],
    modelSuggestions: ["U6 Lite", "EAP610", "Instant On AP22", "AP 360", "CBW150AX", "cAP ax"],
  },
  {
    key: "camera",
    label: "Câmera IP",
    description: "CFTV e videomonitoramento",
    icon: "camera",
    fillColor: "#251f33",
    accentColor: "#fb923c",
    brandSuggestions: ["Intelbras", "Hikvision", "Dahua", "Ubiquiti", "Axis", "Reolink"],
    modelSuggestions: ["VIP 1230", "DS-2CD2143G2-I", "IPC-HDW2431T-AS", "G5 Bullet", "M2026-LE", "RLC-810A"],
  },
  {
    key: "printer",
    label: "Impressora",
    description: "Periféricos de rede",
    icon: "printer",
    fillColor: "#22252d",
    accentColor: "#a3e635",
    brandSuggestions: ["HP", "Epson", "Brother", "Canon", "Lexmark", "Xerox"],
    modelSuggestions: ["LaserJet Pro 4003", "EcoTank L4260", "DCP-L5652DN", "imageCLASS MF455dw", "MS431dn", "B235"],
  },
  {
    key: "printer3d",
    label: "Impressora 3D",
    description: "Impressoras 3D e estações maker",
    icon: "printer3d",
    fillColor: "#2a2335",
    accentColor: "#f59e0b",
    brandSuggestions: ["Bambu Lab", "Creality", "Prusa", "Anycubic", "Elegoo", "Flashforge"],
    modelSuggestions: ["A1 Combo", "Ender-3 V3 KE", "MK4S", "Kobra 2 Neo", "Neptune 4", "Adventurer 5M"],
  },
  {
    key: "iotswitch",
    label: "Interruptor IoT",
    description: "Automação de iluminação e cenas",
    icon: "iotswitch",
    fillColor: "#1b2a2b",
    accentColor: "#22c55e",
    brandSuggestions: ["Sonoff", "Shelly", "Intelbras", "Positivo Casa Inteligente", "NovaDigital", "Aqara"],
    modelSuggestions: ["TX Ultimate", "Shelly Wall Switch 2", "EWS 1001", "Casa Inteligente Wi-Fi Switch", "SW3", "H1 Smart Switch"],
  },
  {
    key: "iotsocket",
    label: "Tomada IoT",
    description: "Tomadas inteligentes e medição",
    icon: "iotsocket",
    fillColor: "#1b2530",
    accentColor: "#38bdf8",
    brandSuggestions: ["TP-Link Tapo", "Positivo", "Intelbras", "Sonoff", "Shelly", "Geonav"],
    modelSuggestions: ["Tapo P110", "Casa Inteligente Smart Plug", "EWS 301", "S26R2ZB", "Plug S", "Hi by Geonav Smart Plug"],
  },
  {
    key: "firewall",
    label: "Firewall",
    description: "Segmentação e inspeção",
    icon: "firewall",
    fillColor: "#2f1919",
    accentColor: "#f87171",
    brandSuggestions: ["Fortinet", "Sophos", "Netgate", "OPNsense", "Cisco", "WatchGuard"],
    modelSuggestions: ["FortiGate 40F", "XGS 87", "Netgate 4200", "OPNsense Appliance", "Firepower 1010", "Firebox T25"],
  },
  {
    key: "group",
    label: "Grupo / VLAN",
    description: "Contêiner visual para subnet e zonas",
    icon: "group",
    fillColor: "#14343e",
    accentColor: "#38bdf8",
    brandSuggestions: [],
    modelSuggestions: [],
    nodeType: "groupNode",
  },
];

export function findCatalogEntry(deviceType: string) {
  return (
    deviceCatalog.find((entry) => entry.key === deviceType) ??
    deviceCatalog.find((entry) => entry.key === "computer")!
  );
}

export function getBrandSuggestions(deviceType: string) {
  return findCatalogEntry(deviceType).brandSuggestions;
}

export function getModelSuggestions(deviceType: string) {
  return findCatalogEntry(deviceType).modelSuggestions;
}

export function inferDeviceType(scanDevice: ScanDevice) {
  if (scanDevice.typeHint) {
    return findCatalogEntry(scanDevice.typeHint).key;
  }

  const hostname = (scanDevice.hostname ?? "").toLowerCase();
  if (hostname.includes("cam")) return "camera";
  if (hostname.includes("3d") || hostname.includes("octoprint") || hostname.includes("bambu")) return "printer3d";
  if (hostname.includes("plug") || hostname.includes("tomada")) return "iotsocket";
  if (hostname.includes("shelly") || hostname.includes("interruptor") || hostname.includes("relay")) return "iotswitch";
  if (hostname.includes("printer")) return "printer";
  if (hostname.includes("rasp") || hostname.includes("raspberry") || hostname.includes("pi-hole")) return "raspberrypi";
  if (hostname.includes("router")) return "router";
  if (hostname.includes("switch")) return "switch";
  if (hostname.includes("wifi") || hostname.includes("ap")) return "wifi";
  if (hostname.includes("firewall")) return "firewall";
  if (hostname.includes("srv")) return "server";
  return "computer";
}

export function createBlankDocument(): DiagramDocument {
  return {
    metadata: {
      name: "Projeto sem título",
      description: "Novo diagrama de rede",
      theme: "dark",
      showGrid: true,
      snapToGrid: false,
      showLegend: true,
    },
    nodes: [],
    edges: [],
    viewport: { x: 0, y: 0, zoom: 1 },
    customIcons: [],
  };
}

function baseNodeData(entry: DeviceCatalogEntry): DiagramNodeData {
  return {
    label: entry.label,
    deviceType: entry.key,
    brand: entry.brandSuggestions[0] || undefined,
    model: entry.modelSuggestions[0] || undefined,
    location: undefined,
    status: "unknown",
    fillColor: entry.fillColor,
    accentColor: entry.accentColor,
    icon: { kind: "preset", value: entry.icon },
    showLabel: true,
  };
}

export function buildNodeFromCatalog(entry: DeviceCatalogEntry, position: { x: number; y: number }): DiagramNode {
  const id = createId();
  const nodeType = entry.nodeType ?? "deviceNode";
  const width = nodeType === "groupNode" ? DEFAULT_GROUP_NODE_WIDTH : DEFAULT_DEVICE_NODE_WIDTH;
  const height = nodeType === "groupNode" ? DEFAULT_GROUP_NODE_HEIGHT : DEFAULT_DEVICE_NODE_HEIGHT;
  return {
    id,
    type: nodeType,
    position,
    width,
    height,
    measured: { width, height },
    style:
      nodeType === "groupNode"
        ? {
            width,
            height,
          }
        : undefined,
    data:
      nodeType === "groupNode"
        ? {
            ...baseNodeData(entry),
            label: "Nova VLAN",
            notes: "Use este bloco para agrupar zonas, VLANs ou sub-redes.",
            groupTag: "segmento",
            subnet: "192.168.50.0/24",
          }
        : baseNodeData(entry),
  };
}

function normalizeNode(node: DiagramNode): DiagramNode {
  const nodeType = node.type === "groupNode" ? "groupNode" : "deviceNode";
  const width =
    nodeType === "groupNode"
      ? typeof node.width === "number"
        ? node.width
        : DEFAULT_GROUP_NODE_WIDTH
      : typeof node.width === "number"
        ? Math.max(node.width, DEFAULT_DEVICE_NODE_WIDTH)
        : DEFAULT_DEVICE_NODE_WIDTH;
  const height =
    typeof node.height === "number"
      ? node.height
      : nodeType === "groupNode"
        ? DEFAULT_GROUP_NODE_HEIGHT
        : DEFAULT_DEVICE_NODE_HEIGHT;

  return {
    ...node,
    type: nodeType,
    position: node.position ?? { x: 0, y: 0 },
    width,
    height,
    measured: node.measured ?? { width, height },
    style:
      nodeType === "groupNode"
        ? {
            ...(node.style ?? {}),
            width: typeof node.style?.width === "number" ? node.style.width : width,
            height: typeof node.style?.height === "number" ? node.style.height : height,
          }
        : node.style,
  };
}

export function normalizeDiagramDocument(input: DiagramDocument): DiagramDocument {
  return {
    ...input,
    metadata: {
      ...input.metadata,
      showLegend: input.metadata.showLegend ?? true,
    },
    nodes: input.nodes.map((node) => normalizeNode(node)),
    edges: input.edges.map((edge) => ({
      ...edge,
      data: edge.data ? { ...edge.data } : undefined,
      style: edge.style ? { ...edge.style } : undefined,
    })),
    viewport: input.viewport ?? { x: 0, y: 0, zoom: 1 },
    customIcons: Array.isArray(input.customIcons) ? input.customIcons.map((icon) => ({ ...icon })) : [],
  };
}

export function buildNodeFromScan(scanDevice: ScanDevice, position: { x: number; y: number }): DiagramNode {
  const entry = findCatalogEntry(inferDeviceType(scanDevice));
  const notes = [
    scanDevice.profileSummary,
    `Descoberto via ${scanDevice.discoverySources.join(", ")}`,
    scanDevice.openPorts?.length ? `Portas abertas: ${scanDevice.openPorts.join(", ")}` : undefined,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    ...buildNodeFromCatalog(entry, position),
    data: {
      ...baseNodeData(entry),
      label: scanDevice.suggestedLabel || scanDevice.hostname || scanDevice.ipAddress,
      deviceType: entry.key,
      brand: scanDevice.vendorHint || entry.brandSuggestions[0] || undefined,
      ipAddress: scanDevice.ipAddress,
      macAddress: scanDevice.macAddress,
      status: scanDevice.reachable ? "active" : "warning",
      notes,
      runtime: {
        source: scanDevice.discoverySources.join(", "),
        lastSeen: scanDevice.lastSeen,
        reachable: scanDevice.reachable,
        profileConfidence: scanDevice.profileConfidence,
        services: scanDevice.serviceHints,
        openPorts: scanDevice.openPorts,
      },
    },
  };
}

export function sanitizeImportedDocument(input: unknown): DiagramDocument {
  const fallback = createBlankDocument();

  if (!input || typeof input !== "object") {
    return fallback;
  }

  const candidate = input as Partial<DiagramDocument>;
  return normalizeDiagramDocument({
    metadata: {
      name: candidate.metadata?.name || fallback.metadata.name,
      description: candidate.metadata?.description || fallback.metadata.description,
      theme: candidate.metadata?.theme === "light" ? "light" : "dark",
      showGrid: candidate.metadata?.showGrid ?? true,
      snapToGrid: candidate.metadata?.snapToGrid ?? false,
      showLegend: candidate.metadata?.showLegend ?? true,
      lastSavedAt: candidate.metadata?.lastSavedAt,
    },
    nodes: Array.isArray(candidate.nodes) ? candidate.nodes : [],
    edges: Array.isArray(candidate.edges) ? candidate.edges : [],
    viewport: candidate.viewport || fallback.viewport,
    customIcons: Array.isArray(candidate.customIcons) ? candidate.customIcons : [],
  });
}
