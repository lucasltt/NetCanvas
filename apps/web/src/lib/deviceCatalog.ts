import type { DeviceProfile, DiagramDocument, DiagramNode, DiagramNodeData, ScanDevice } from "../types";
import { createId } from "./ids";

export type DeviceCatalogEntry = DeviceProfile;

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
const DEFAULT_DEVICE_NODE_HEIGHT = 92;
const DEFAULT_GROUP_NODE_WIDTH = 320;
const DEFAULT_GROUP_NODE_HEIGHT = 220;
const DEFAULT_INPUT_PORTS = 1;
const DEFAULT_OUTPUT_PORTS = 1;

export const deviceCatalog: DeviceCatalogEntry[] = [
  {
    key: "modem",
    label: "Modem",
    description: "Ponto de entrada do provedor",
    icon: "modem",
    fillColor: "#332516",
    accentColor: "#f4b740",
    brandSuggestions: ["Intelbras", "TP-Link", "Arris", "ZTE", "Huawei", "Nokia"],
    modelSuggestions: ["CM550", "TD-8816", "TG2492", "ZXHN H298A", "HG8145X6"],
    inputPorts: 1,
    outputPorts: 1,
  },
  {
    key: "router",
    label: "Roteador",
    description: "Gateway, NAT e DHCP",
    icon: "router",
    fillColor: "#12283e",
    accentColor: "#53d1b6",
    brandSuggestions: ["MikroTik", "Ubiquiti", "TP-Link", "ASUS", "Cisco", "Intelbras", "Mercusys"],
    modelSuggestions: ["hAP ax3", "ER605", "UniFi Dream Router", "RT-AX58U", "RV340"],
    inputPorts: 1,
    outputPorts: 4,
  },
  {
    key: "switch",
    label: "Switch",
    description: "Distribuição de portas e VLANs",
    icon: "switch",
    fillColor: "#18293b",
    accentColor: "#7dd3fc",
    brandSuggestions: ["TP-Link", "Cisco", "MikroTik", "Ubiquiti", "Aruba", "Intelbras"],
    modelSuggestions: ["TL-SG2210MP", "CBS250-24P-4G", "CRS326-24G-2S+", "USW-24-PoE", "1930 24G"],
    inputPorts: 2,
    outputPorts: 12,
  },
  {
    key: "computer",
    label: "Desktop",
    description: "Estações fixas e workstations",
    icon: "computer",
    fillColor: "#1e2434",
    accentColor: "#60a5fa",
    brandSuggestions: ["Dell", "HP", "Lenovo", "Custom", "Apple", "Acer"],
    modelSuggestions: ["OptiPlex 7010", "EliteDesk 800 G9", "ThinkCentre M90s", "Workstation Ryzen", "Mac mini M4"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "notebook",
    label: "Notebook",
    description: "Clientes móveis",
    icon: "notebook",
    fillColor: "#1f2430",
    accentColor: "#86efac",
    brandSuggestions: ["Dell", "Lenovo", "Apple", "ASUS", "Acer", "Samsung"],
    modelSuggestions: ["Latitude 5440", "ThinkPad T14", "MacBook Air M3", "Zenbook 14", "Aspire 5"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "server",
    label: "Servidor",
    description: "Serviços locais e hosts críticos",
    icon: "server",
    fillColor: "#202332",
    accentColor: "#f87171",
    brandSuggestions: ["Dell EMC", "HPE", "Lenovo", "Supermicro", "QNAP", "Synology"],
    modelSuggestions: ["PowerEdge T150", "ProLiant ML30 Gen11", "ThinkSystem ST50", "SuperServer 5019", "TS-464"],
    inputPorts: 2,
    outputPorts: 0,
  },
  {
    key: "vm",
    label: "Máquina virtual",
    description: "Máquinas virtuais e containers",
    icon: "vm",
    fillColor: "#212034",
    accentColor: "#c084fc",
    brandSuggestions: ["VMware", "Proxmox", "Microsoft", "Canonical", "Red Hat", "TrueNAS"],
    modelSuggestions: ["Ubuntu Server 24.04", "Windows Server 2022", "Debian 12", "OPNsense VM", "Rocky Linux 9"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "television",
    label: "Televisão",
    description: "Smart TVs e painéis conectados",
    icon: "television",
    fillColor: "#1b2336",
    accentColor: "#38bdf8",
    brandSuggestions: ["Samsung", "LG", "Sony", "TCL", "Philips", "AOC"],
    modelSuggestions: ["Neo QLED QN90D", "OLED C4", "Bravia X90L", "C845", "The One"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "console",
    label: "Console",
    description: "Videogames e centrais multimídia",
    icon: "console",
    fillColor: "#251f33",
    accentColor: "#f97316",
    brandSuggestions: ["Sony", "Microsoft", "Nintendo", "Valve", "ASUS", "Logitech G"],
    modelSuggestions: ["PlayStation 5", "Xbox Series X", "Nintendo Switch OLED", "Steam Deck OLED", "ROG Ally X"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "raspberrypi",
    label: "Raspberry Pi",
    description: "Automação, edge e serviços leves",
    icon: "raspberrypi",
    fillColor: "#243021",
    accentColor: "#84cc16",
    brandSuggestions: ["Raspberry Pi", "Seeed Studio", "Freenove", "Argon40", "Geekworm", "Pimoroni"],
    modelSuggestions: ["Raspberry Pi 5 8GB", "Raspberry Pi 4 4GB", "Compute Module 4", "Raspberry Pi Zero 2 W", "Raspberry Pi 400"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "wifi",
    label: "Wi-Fi",
    description: "APs, celulares, tablets e IoT",
    icon: "wifi",
    fillColor: "#162c2e",
    accentColor: "#facc15",
    brandSuggestions: ["Ubiquiti", "TP-Link", "Aruba", "Intelbras", "Cisco", "MikroTik"],
    modelSuggestions: ["U6 Lite", "EAP610", "Instant On AP22", "AP 360", "CBW150AX"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "camera",
    label: "Câmera IP",
    description: "CFTV e videomonitoramento",
    icon: "camera",
    fillColor: "#251f33",
    accentColor: "#fb923c",
    brandSuggestions: ["Intelbras", "Hikvision", "Dahua", "Ubiquiti", "Axis", "Reolink"],
    modelSuggestions: ["VIP 1230", "DS-2CD2143G2-I", "IPC-HDW2431T-AS", "G5 Bullet", "M2026-LE"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "printer",
    label: "Impressora",
    description: "Periféricos de rede",
    icon: "printer",
    fillColor: "#22252d",
    accentColor: "#a3e635",
    brandSuggestions: ["HP", "Epson", "Brother", "Canon", "Lexmark", "Xerox"],
    modelSuggestions: ["LaserJet Pro 4003", "EcoTank L4260", "DCP-L5652DN", "imageCLASS MF455dw", "MS431dn"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "printer3d",
    label: "Impressora 3D",
    description: "Impressoras 3D e estações maker",
    icon: "printer3d",
    fillColor: "#2a2335",
    accentColor: "#f59e0b",
    brandSuggestions: ["Bambu Lab", "Creality", "Prusa", "Anycubic", "Elegoo", "Flashforge"],
    modelSuggestions: ["A1 Combo", "Ender-3 V3 KE", "MK4S", "Kobra 2 Neo", "Neptune 4"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "iotswitch",
    label: "Interruptor IoT",
    description: "Automação de iluminação e cenas",
    icon: "iotswitch",
    fillColor: "#1b2a2b",
    accentColor: "#22c55e",
    brandSuggestions: ["Sonoff", "Shelly", "Intelbras", "Positivo Casa Inteligente", "NovaDigital", "Aqara"],
    modelSuggestions: ["TX Ultimate", "Shelly Wall Switch 2", "EWS 1001", "Casa Inteligente Wi-Fi Switch", "SW3"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "iotsocket",
    label: "Tomada IoT",
    description: "Tomadas inteligentes e medição",
    icon: "iotsocket",
    fillColor: "#1b2530",
    accentColor: "#38bdf8",
    brandSuggestions: ["TP-Link Tapo", "Positivo", "Intelbras", "Sonoff", "Shelly", "Geonav"],
    modelSuggestions: ["Tapo P110", "Casa Inteligente Smart Plug", "EWS 301", "S26R2ZB", "Plug S"],
    inputPorts: 1,
    outputPorts: 0,
  },
  {
    key: "firewall",
    label: "Firewall",
    description: "Segmentação e inspeção",
    icon: "firewall",
    fillColor: "#2f1919",
    accentColor: "#f87171",
    brandSuggestions: ["Fortinet", "Sophos", "Netgate", "OPNsense", "Cisco", "WatchGuard"],
    modelSuggestions: ["FortiGate 40F", "XGS 87", "Netgate 4200", "OPNsense Appliance", "Firepower 1010"],
    inputPorts: 1,
    outputPorts: 1,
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
    inputPorts: 0,
    outputPorts: 0,
    nodeType: "groupNode",
  },
];

function normalizeSuggestions(values: string[] | undefined) {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const value of values ?? []) {
    const next = value.trim();
    if (!next) {
      continue;
    }
    const key = next.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    normalized.push(next);
  }
  return normalized;
}

function findCaseInsensitiveMatch(values: string[], target: string) {
  const normalizedTarget = target.trim().toLowerCase();
  if (!normalizedTarget) {
    return undefined;
  }

  return values.find((value) => value.toLowerCase() === normalizedTarget);
}

function normalizeBrandModelAssociations(profile: DeviceProfile) {
  const normalizedBrands = normalizeSuggestions(profile.brandSuggestions);
  const fallbackModels = normalizeSuggestions(profile.modelSuggestions);
  const normalizedMap: Record<string, string[]> = {};

  for (const brand of normalizedBrands) {
    normalizedMap[brand] = [];
  }

  if (profile.brandModels && typeof profile.brandModels === "object") {
    for (const [rawBrand, rawModels] of Object.entries(profile.brandModels)) {
      const brandName = rawBrand.trim();
      if (!brandName) {
        continue;
      }

      const existingBrand = findCaseInsensitiveMatch(normalizedBrands, brandName);
      const canonicalBrand = existingBrand ?? brandName;
      if (!existingBrand) {
        normalizedBrands.push(canonicalBrand);
      }

      normalizedMap[canonicalBrand] = normalizeSuggestions(Array.isArray(rawModels) ? rawModels : []);
    }
  }

  for (const brand of normalizedBrands) {
    if (!normalizedMap[brand]) {
      normalizedMap[brand] = [...fallbackModels];
    }
  }

  const mergedModels = normalizeSuggestions([
    ...fallbackModels,
    ...normalizedBrands.flatMap((brand) => normalizedMap[brand] ?? []),
  ]);

  return {
    brands: normalizedBrands,
    models: mergedModels,
    brandModels: normalizedMap,
  };
}

function clampPortCount(value: number | undefined, fallback: number) {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.min(64, Math.round(value as number)));
}

export function normalizePortCount(value: number | undefined, fallback = DEFAULT_INPUT_PORTS) {
  return clampPortCount(value, fallback);
}

export function calculateDeviceNodeHeight(inputPorts?: number, outputPorts?: number) {
  const maxPorts = Math.max(normalizePortCount(inputPorts, DEFAULT_INPUT_PORTS), normalizePortCount(outputPorts, DEFAULT_OUTPUT_PORTS), 1);
  return Math.max(DEFAULT_DEVICE_NODE_HEIGHT, 60 + maxPorts * 8);
}

function toTitleFromKey(value: string) {
  const cleaned = value.replace(/[-_]+/g, " ").trim();
  if (!cleaned) {
    return "Dispositivo";
  }

  return cleaned
    .split(" ")
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(" ");
}

export function normalizeDeviceProfile(profile: DeviceProfile): DeviceProfile {
  const key = profile.key.trim().toLowerCase();
  const isGroup = profile.nodeType === "groupNode";
  const normalizedAssociations = normalizeBrandModelAssociations(profile);

  return {
    key: key || "custom-device",
    label: profile.label.trim() || toTitleFromKey(key),
    description: profile.description.trim() || "Perfil personalizado",
    icon: profile.icon.trim() || "computer",
    fillColor: profile.fillColor || "#1e2434",
    accentColor: profile.accentColor || "#60a5fa",
    brandSuggestions: normalizedAssociations.brands,
    modelSuggestions: normalizedAssociations.models,
    brandModels: normalizedAssociations.brandModels,
    inputPorts: clampPortCount(profile.inputPorts, isGroup ? 0 : DEFAULT_INPUT_PORTS),
    outputPorts: clampPortCount(profile.outputPorts, isGroup ? 0 : DEFAULT_OUTPUT_PORTS),
    nodeType: isGroup ? "groupNode" : "deviceNode",
  };
}

export function getDeviceCatalog(customProfiles: DeviceProfile[] = []) {
  const merged = new Map(deviceCatalog.map((entry) => {
    const normalized = normalizeDeviceProfile(entry);
    return [normalized.key, normalized] as const;
  }));
  for (const profile of customProfiles) {
    const normalized = normalizeDeviceProfile(profile);
    merged.set(normalized.key, normalized);
  }
  return [...merged.values()];
}

function createFallbackEntry(deviceType: string): DeviceCatalogEntry {
  const normalized = deviceType.trim().toLowerCase() || "computer";
  return {
    key: normalized,
    label: toTitleFromKey(normalized),
    description: "Perfil personalizado",
    icon: "computer",
    fillColor: "#1e2434",
    accentColor: "#60a5fa",
    brandSuggestions: [],
    modelSuggestions: [],
    brandModels: {},
    inputPorts: DEFAULT_INPUT_PORTS,
    outputPorts: DEFAULT_OUTPUT_PORTS,
    nodeType: "deviceNode",
  };
}

export function findCatalogEntry(deviceType: string, customProfiles: DeviceProfile[] = []) {
  const catalog = getDeviceCatalog(customProfiles);
  return catalog.find((entry) => entry.key === deviceType) ?? createFallbackEntry(deviceType);
}

export function getBrandSuggestions(deviceType: string, customProfiles: DeviceProfile[] = []) {
  return findCatalogEntry(deviceType, customProfiles).brandSuggestions;
}

export function getModelsForBrand(entry: DeviceCatalogEntry, brand?: string) {
  const brandModels = entry.brandModels ?? {};
  const targetBrand = findCaseInsensitiveMatch(Object.keys(brandModels), brand ?? "");

  if (targetBrand) {
    return brandModels[targetBrand] ?? [];
  }

  const firstBrand = entry.brandSuggestions[0];
  if (!firstBrand) {
    return [];
  }

  const defaultBrand = findCaseInsensitiveMatch(Object.keys(brandModels), firstBrand);
  if (!defaultBrand) {
    return [];
  }

  return brandModels[defaultBrand] ?? [];
}

export function getModelSuggestions(deviceType: string, customProfiles: DeviceProfile[] = [], brand?: string) {
  const entry = findCatalogEntry(deviceType, customProfiles);
  return getModelsForBrand(entry, brand);
}

export function getDefaultBrandAndModel(entry: DeviceCatalogEntry) {
  const brand = entry.brandSuggestions[0] ?? "";
  const model = getModelsForBrand(entry, brand)[0] ?? "";
  return { brand, model };
}

export function inferDeviceType(scanDevice: ScanDevice, customProfiles: DeviceProfile[] = []) {
  if (scanDevice.typeHint) {
    return findCatalogEntry(scanDevice.typeHint, customProfiles).key;
  }

  const hostname = (scanDevice.hostname ?? "").toLowerCase();
  if (hostname.includes("cam")) return "camera";
  if (hostname.includes("tv") || hostname.includes("bravia") || hostname.includes("roku")) return "television";
  if (hostname.includes("playstation") || hostname.includes("xbox") || hostname.includes("steamdeck")) return "console";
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
  return findCatalogEntry("computer", customProfiles).key;
}

const likelyWirelessClientTypes = new Set([
  "notebook",
  "television",
  "console",
  "iotswitch",
  "iotsocket",
  "wifi",
]);

function inferWirelessProfile(scanDevice: ScanDevice, inferredType: string) {
  const hostname = (scanDevice.hostname ?? "").toLowerCase();
  const services = (scanDevice.serviceHints ?? []).map((value) => value.toLowerCase());
  const hasApKeyword = /\b(ap|hotspot|mesh|ssid|access-point|wireless-router)\b/.test(hostname);
  const hasWirelessKeyword = /\b(wifi|wi-fi|wlan|iphone|android|tablet|mobile)\b/.test(hostname);
  const looksLikeApService =
    services.some((value) => value.includes("unifi")) ||
    services.some((value) => value.includes("hostap")) ||
    services.some((value) => value.includes("_workstation._tcp") && value.includes("router"));

  const actsAsAccessPoint = inferredType === "wifi" || hasApKeyword || looksLikeApService;
  const connectsViaWifi = !actsAsAccessPoint && (likelyWirelessClientTypes.has(inferredType) || hasWirelessKeyword);

  return {
    connectsViaWifi,
    actsAsAccessPoint,
  };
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
      autoLayoutMode: "minimalCrossing",
    },
    nodes: [],
    edges: [],
    viewport: { x: 0, y: 0, zoom: 1 },
    customIcons: [],
    customDeviceProfiles: [],
  };
}

function baseNodeData(entry: DeviceCatalogEntry): DiagramNodeData {
  const isGroup = entry.nodeType === "groupNode";
  const defaults = getDefaultBrandAndModel(entry);
  const isWifiType = entry.key === "wifi";
  return {
    label: entry.label,
    deviceType: entry.key,
    brand: defaults.brand || undefined,
    model: defaults.model || undefined,
    location: undefined,
    status: "unknown",
    fillColor: entry.fillColor,
    accentColor: entry.accentColor,
    icon: { kind: "preset", value: entry.icon },
    showLabel: true,
    inputPorts: isGroup ? 0 : clampPortCount(entry.inputPorts, DEFAULT_INPUT_PORTS),
    outputPorts: isGroup ? 0 : clampPortCount(entry.outputPorts, DEFAULT_OUTPUT_PORTS),
    connectsViaWifi: false,
    actsAsAccessPoint: isGroup ? false : isWifiType,
  };
}

export function buildNodeFromCatalog(entry: DeviceCatalogEntry, position: { x: number; y: number }): DiagramNode {
  const id = createId();
  const nodeType = entry.nodeType ?? "deviceNode";
  const width = nodeType === "groupNode" ? DEFAULT_GROUP_NODE_WIDTH : DEFAULT_DEVICE_NODE_WIDTH;
  const height =
    nodeType === "groupNode"
      ? DEFAULT_GROUP_NODE_HEIGHT
      : calculateDeviceNodeHeight(entry.inputPorts, entry.outputPorts);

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

function normalizeNode(node: DiagramNode, customProfiles: DeviceProfile[]): DiagramNode {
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
      ? nodeType === "groupNode"
        ? node.height
        : Math.max(node.height, calculateDeviceNodeHeight(node.data.inputPorts, node.data.outputPorts))
      : nodeType === "groupNode"
        ? DEFAULT_GROUP_NODE_HEIGHT
        : calculateDeviceNodeHeight(node.data.inputPorts, node.data.outputPorts);
  const entry = findCatalogEntry(node.data.deviceType, customProfiles);
  const isGroup = nodeType === "groupNode";

  return {
    ...node,
    type: nodeType,
    position: node.position ?? { x: 0, y: 0 },
    width,
    height,
    measured: node.measured ?? { width, height },
    data: {
      ...node.data,
      inputPorts: isGroup ? 0 : clampPortCount(node.data.inputPorts, clampPortCount(entry.inputPorts, DEFAULT_INPUT_PORTS)),
      outputPorts: isGroup ? 0 : clampPortCount(node.data.outputPorts, clampPortCount(entry.outputPorts, DEFAULT_OUTPUT_PORTS)),
      connectsViaWifi: isGroup ? false : Boolean(node.data.connectsViaWifi),
      actsAsAccessPoint: isGroup ? false : Boolean(node.data.actsAsAccessPoint ?? entry.key === "wifi"),
    },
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
  const customProfiles = Array.isArray(input.customDeviceProfiles)
    ? input.customDeviceProfiles.map((profile) => normalizeDeviceProfile(profile))
    : [];

  return {
    ...input,
    metadata: {
      ...input.metadata,
      showLegend: input.metadata.showLegend ?? true,
      autoLayoutMode: input.metadata.autoLayoutMode === "compact" ? "compact" : "minimalCrossing",
    },
    nodes: input.nodes.map((node) => normalizeNode(node, customProfiles)),
    edges: input.edges.map((edge) => ({
      ...edge,
      data: edge.data ? { ...edge.data } : undefined,
      style: edge.style ? { ...edge.style } : undefined,
    })),
    viewport: input.viewport ?? { x: 0, y: 0, zoom: 1 },
    customIcons: Array.isArray(input.customIcons) ? input.customIcons.map((icon) => ({ ...icon })) : [],
    customDeviceProfiles: customProfiles,
  };
}

export function buildNodeFromScan(
  scanDevice: ScanDevice,
  position: { x: number; y: number },
  customProfiles: DeviceProfile[] = [],
): DiagramNode {
  const inferredType = inferDeviceType(scanDevice, customProfiles);
  const entry = findCatalogEntry(inferredType, customProfiles);
  const defaults = getDefaultBrandAndModel(entry);
  const suggestedBrand = scanDevice.vendorHint || defaults.brand;
  const suggestedModels = getModelsForBrand(entry, suggestedBrand);
  const wirelessProfile = inferWirelessProfile(scanDevice, entry.key);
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
      brand: suggestedBrand || undefined,
      model: suggestedModels[0] || defaults.model || undefined,
      ipAddress: scanDevice.ipAddress,
      macAddress: scanDevice.macAddress,
      status: scanDevice.reachable ? "active" : "warning",
      connectsViaWifi: wirelessProfile.connectsViaWifi,
      actsAsAccessPoint: wirelessProfile.actsAsAccessPoint,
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
      autoLayoutMode:
        candidate.metadata?.autoLayoutMode === "compact" ? "compact" : "minimalCrossing",
      lastSavedAt: candidate.metadata?.lastSavedAt,
    },
    nodes: Array.isArray(candidate.nodes) ? candidate.nodes : [],
    edges: Array.isArray(candidate.edges) ? candidate.edges : [],
    viewport: candidate.viewport || fallback.viewport,
    customIcons: Array.isArray(candidate.customIcons) ? candidate.customIcons : [],
    customDeviceProfiles: Array.isArray(candidate.customDeviceProfiles) ? candidate.customDeviceProfiles : [],
  });
}
