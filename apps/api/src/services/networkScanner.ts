import dns from "node:dns/promises";
import { execFile } from "node:child_process";
import net from "node:net";
import { networkInterfaces } from "node:os";
import { promisify } from "node:util";
import { Bonjour } from "bonjour-service";
import { randomUUID } from "node:crypto";
import type { NetworkInterfaceSuggestion, ScanDevice } from "../types.js";

const execFileAsync = promisify(execFile);

function ipToInt(ip: string) {
  return ip.split(".").reduce((acc, octet) => (acc << 8) + Number(octet), 0) >>> 0;
}

function intToIp(value: number) {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join(".");
}

function netmaskToPrefix(netmask: string) {
  return netmask
    .split(".")
    .map((octet) => Number(octet).toString(2).padStart(8, "0"))
    .join("")
    .replace(/0+$/, "").length;
}

function isPrivateIpv4(address: string) {
  return (
    address.startsWith("10.") ||
    address.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(address)
  );
}

function isLikelyVirtualInterface(name: string) {
  return /(nord|vpn|tailscale|zerotier|hamachi|docker|wsl|hyper-v|vethernet|virtualbox|vmware|tap|wireguard|tunnel|loopback)/i.test(
    name,
  );
}

function isLikelyPhysicalInterface(name: string) {
  return /(ethernet|wi-?fi|wlan|lan|en\d|eth\d)/i.test(name);
}

const vendorByMacPrefix: Record<string, string> = {
  "24:5A:4C": "Ubiquiti",
  "28:CD:C1": "Raspberry Pi",
  "2C:CF:67": "Raspberry Pi",
  "48:8F:5A": "MikroTik",
  "50:C7:BF": "TP-Link",
  "68:72:51": "Ubiquiti",
  "B8:27:EB": "Raspberry Pi",
  "CC:2D:E0": "MikroTik",
  "D4:CA:6D": "MikroTik",
  "D8:3A:DD": "Raspberry Pi",
  "DC:A6:32": "Raspberry Pi",
  "E4:5F:01": "Raspberry Pi",
  "F4:92:BF": "Ubiquiti",
};

const serviceByPort: Record<number, string> = {
  22: "SSH",
  53: "DNS",
  80: "HTTP",
  443: "HTTPS",
  445: "SMB",
  515: "LPD",
  554: "RTSP",
  631: "IPP",
  1883: "MQTT",
  3074: "Console",
  3389: "RDP",
  5000: "NAS",
  8008: "Cast",
  8009: "Cast TLS",
  8080: "HTTP alt",
  8291: "WinBox",
  8443: "HTTPS alt",
  8728: "API MikroTik",
  8729: "API MikroTik TLS",
  8883: "MQTT TLS",
  9100: "JetDirect",
  32400: "Plex",
};

const deviceTypeLabels: Record<string, string> = {
  modem: "Modem",
  router: "Roteador",
  switch: "Switch",
  computer: "Computador",
  server: "Servidor",
  television: "Televisão",
  console: "Console",
  raspberrypi: "Raspberry Pi",
  wifi: "Wi-Fi",
  camera: "Câmera IP",
  printer: "Impressora",
  printer3d: "Impressora 3D",
  iotswitch: "Interruptor IoT",
  iotsocket: "Tomada IoT",
  firewall: "Firewall",
};

function getVendorHint(macAddress?: string) {
  if (!macAddress) {
    return undefined;
  }

  const normalized = macAddress.replace(/-/g, ":").toUpperCase();
  return vendorByMacPrefix[normalized.slice(0, 8)];
}

function getInterfaceScore(name: string, address: string, mac?: string) {
  let score = 0;
  if (isPrivateIpv4(address)) score += 45;
  if (isLikelyPhysicalInterface(name)) score += 35;
  if (isLikelyVirtualInterface(name)) score -= 90;
  if (!mac || mac === "00:00:00:00:00:00") score -= 10;
  if (address.startsWith("169.254.")) score -= 100;
  return score;
}

function cidrRange(cidr: string, maxHosts = 256) {
  const [baseIp, prefixText] = cidr.split("/");
  const prefix = Number(prefixText);
  const base = ipToInt(baseIp);
  const size = 2 ** (32 - prefix);
  const network = base & (~(size - 1) >>> 0);
  const firstHost = network + 1;
  const lastHost = network + size - 2;
  const hosts: string[] = [];
  const seen = new Set<number>();

  function pushCandidate(candidate: number) {
    if (
      candidate < firstHost ||
      candidate > lastHost ||
      candidate === base ||
      seen.has(candidate) ||
      hosts.length >= maxHosts
    ) {
      return;
    }
    seen.add(candidate);
    hosts.push(intToIp(candidate));
  }

  if (base >= firstHost && base <= lastHost) {
    if (prefix < 24) {
      const local24Network = base & 0xffffff00;
      const local24First = Math.max(firstHost, local24Network + 1);
      const local24Last = Math.min(lastHost, local24Network + 254);

      for (let current = local24First; current <= local24Last && hosts.length < maxHosts; current += 1) {
        pushCandidate(current);
      }
    }

    let offset = 1;
    while (hosts.length < maxHosts) {
      const before = hosts.length;
      pushCandidate(base - offset);
      pushCandidate(base + offset);

      if (before === hosts.length && base - offset < firstHost && base + offset > lastHost) {
        break;
      }

      offset += 1;
    }

    return hosts;
  }

  for (let current = firstHost; current <= lastHost && hosts.length < maxHosts; current += 1) {
    hosts.push(intToIp(current));
  }

  return hosts;
}

function isWindows() {
  return process.platform === "win32";
}

async function pingHost(ipAddress: string, timeoutMs: number) {
  try {
    if (isWindows()) {
      await execFileAsync("ping", ["-n", "1", "-w", String(timeoutMs), ipAddress], {
        windowsHide: true,
      });
    } else {
      const timeoutSeconds = Math.max(1, Math.ceil(timeoutMs / 1000));
      await execFileAsync("ping", ["-c", "1", "-W", String(timeoutSeconds), ipAddress]);
    }
    return true;
  } catch {
    return false;
  }
}

async function getArpTable() {
  try {
    const { stdout } = await execFileAsync("arp", ["-a"], { windowsHide: true });
    const table = new Map<string, string>();
    const matches = stdout.matchAll(
      /(?<ip>\d+\.\d+\.\d+\.\d+)[^\n\r]*?(?<mac>([0-9a-f]{2}[:-]){5}[0-9a-f]{2})/gim,
    );
    for (const match of matches) {
      const ip = match.groups?.ip;
      const mac = match.groups?.mac?.replace(/-/g, ":").toUpperCase();
      if (ip && mac) {
        table.set(ip, mac);
      }
    }
    return table;
  } catch {
    return new Map<string, string>();
  }
}

async function reverseLookup(ipAddress: string) {
  try {
    const [hostname] = await dns.reverse(ipAddress);
    return hostname;
  } catch {
    return undefined;
  }
}

async function probePort(ipAddress: string, port: number, timeoutMs: number) {
  return new Promise<boolean>((resolve) => {
    const socket = net.createConnection({ host: ipAddress, port });
    const finish = (value: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(value);
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

async function probeCommonPorts(ipAddress: string, timeoutMs: number) {
  const ports = [
    22,
    53,
    80,
    443,
    445,
    515,
    554,
    631,
    1883,
    3074,
    3389,
    5000,
    8008,
    8009,
    8080,
    8291,
    8443,
    8728,
    8729,
    8883,
    9100,
    32400,
  ];
  const results = await Promise.all(
    ports.map(async (port) => ({
      port,
      open: await probePort(ipAddress, port, timeoutMs),
    })),
  );

  return results.filter((item) => item.open).map((item) => item.port);
}

function uniqueStrings(values: Array<string | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)).map((value) => value.trim()))];
}

function normalizeHostname(hostname?: string) {
  return hostname?.replace(/\.$/, "");
}

function prettifyHostname(hostname?: string) {
  const base = normalizeHostname(hostname)?.split(".")[0];
  if (!base) {
    return undefined;
  }

  const cleaned = base.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return undefined;
  }

  return cleaned
    .split(" ")
    .map((token) =>
      token.length <= 3 ? token.toUpperCase() : `${token[0].toUpperCase()}${token.slice(1)}`,
    )
    .join(" ");
}

function buildSuggestedLabel(typeHint: string, hostname?: string, vendorHint?: string) {
  const hostLabel = prettifyHostname(hostname);
  if (hostLabel) {
    return hostLabel;
  }

  const typeLabel = deviceTypeLabels[typeHint] ?? "Dispositivo";
  if (vendorHint) {
    return `${typeLabel} ${vendorHint}`;
  }

  return typeLabel;
}

function calculateConfidence(bestScore: number, secondScore: number) {
  const base =
    bestScore >= 95
      ? 0.94
      : bestScore >= 75
        ? 0.84
        : bestScore >= 55
          ? 0.74
          : bestScore >= 35
            ? 0.62
            : 0.48;

  const delta = bestScore - secondScore;
  const adjusted =
    delta >= 30 ? base + 0.06 : delta >= 15 ? base + 0.03 : delta <= 5 ? base - 0.08 : base;

  return Number(Math.min(0.99, Math.max(0.35, adjusted)).toFixed(2));
}

function inferDeviceProfile(input: {
  ipAddress: string;
  hostname?: string;
  mdnsSource?: string;
  openPorts?: number[];
  vendorHint?: string;
}) {
  const normalized = normalizeHostname(input.hostname)?.toLowerCase() ?? "";
  const mdnsSource = input.mdnsSource?.toLowerCase() ?? "";
  const openPorts = input.openPorts ?? [];
  const vendorHint = input.vendorHint?.toLowerCase() ?? "";
  const isLikelyGatewayIp = /\.(1|254)$/.test(input.ipAddress);
  const serviceHints = uniqueStrings(openPorts.map((port) => serviceByPort[port]));
  const scores = new Map<string, number>([["computer", 12]]);
  const reasons = new Map<string, string[]>();

  const addScore = (type: string, score: number, reason: string) => {
    scores.set(type, (scores.get(type) ?? 0) + score);
    const current = reasons.get(type) ?? [];
    if (!current.includes(reason)) {
      current.push(reason);
      reasons.set(type, current);
    }
  };

  if (normalized.includes("camera") || normalized.includes("cam") || normalized.includes("hik")) {
    addScore("camera", 60, "nome compatível com câmera");
  }
  if (normalized.includes("dahua") || normalized.includes("reolink")) {
    addScore("camera", 48, "fabricante típico de câmera");
  }
  if (openPorts.includes(554)) {
    addScore("camera", 50, "RTSP aberto");
  }

  if (
    normalized.includes("bambu") ||
    normalized.includes("prusa") ||
    normalized.includes("ender") ||
    normalized.includes("octoprint") ||
    normalized.includes("mainsail") ||
    normalized.includes("fluidd")
  ) {
    addScore("printer3d", 70, "nome compatível com impressão 3D");
  }

  if (
    normalized.includes("printer") ||
    normalized.includes("epson") ||
    normalized.includes("brother") ||
    normalized.includes("laserjet") ||
    normalized.includes("officejet") ||
    normalized.includes("deskjet") ||
    mdnsSource.includes("printer")
  ) {
    addScore("printer", 56, "nome ou mDNS de impressão");
  }
  if (openPorts.includes(9100) || openPorts.includes(631) || openPorts.includes(515)) {
    addScore("printer", 64, "portas típicas de impressão");
  }

  if (
    normalized.includes("tv") ||
    normalized.includes("bravia") ||
    normalized.includes("roku") ||
    normalized.includes("chromecast") ||
    normalized.includes("webos")
  ) {
    addScore("television", 66, "nome compatível com televisão");
  }
  if (openPorts.includes(8008) || openPorts.includes(8009)) {
    addScore("television", 38, "serviços típicos de smart TV/cast");
  }
  if (vendorHint.includes("samsung") || vendorHint.includes("lg") || vendorHint.includes("sony")) {
    addScore("television", 18, `fabricante ${input.vendorHint}`);
  }

  if (
    normalized.includes("playstation") ||
    normalized.includes("ps5") ||
    normalized.includes("xbox") ||
    normalized.includes("steamdeck") ||
    normalized.includes("nintendo")
  ) {
    addScore("console", 72, "nome compatível com console");
  }
  if (openPorts.includes(3074)) {
    addScore("console", 42, "porta típica de console aberta");
  }
  if (vendorHint.includes("sony") || vendorHint.includes("microsoft") || vendorHint.includes("nintendo")) {
    addScore("console", 18, `fabricante ${input.vendorHint}`);
  }

  if (
    normalized.includes("rasp") ||
    normalized.includes("raspberry") ||
    normalized.includes("pi-hole") ||
    normalized.includes("octopi") ||
    normalized.includes("dietpi") ||
    vendorHint.includes("raspberry pi")
  ) {
    addScore("raspberrypi", 70, "pistas fortes de Raspberry Pi");
  }
  if (openPorts.includes(22) && (normalized.includes("pi") || openPorts.includes(53))) {
    addScore("raspberrypi", 34, "SSH com perfil comum de Pi");
  }

  if (
    normalized.includes("shelly") ||
    normalized.includes("sonoff") ||
    normalized.includes("interruptor") ||
    normalized.includes("switchwall") ||
    normalized.includes("wall-switch") ||
    normalized.includes("relay")
  ) {
    addScore("iotswitch", 68, "nome compatível com interruptor inteligente");
  }

  if (
    normalized.includes("tapo") ||
    normalized.includes("plug") ||
    normalized.includes("tomada") ||
    normalized.includes("socket")
  ) {
    addScore("iotsocket", 68, "nome compatível com tomada inteligente");
  }
  if (openPorts.includes(1883) || openPorts.includes(8883)) {
    addScore("iotsocket", 30, "MQTT encontrado");
    addScore("iotswitch", 30, "MQTT encontrado");
  }

  if (normalized.includes("modem") || normalized.includes("ont") || normalized.includes("fiberhome")) {
    addScore("modem", 58, "nome típico de modem/ONT");
  }

  if (
    normalized.includes("router") ||
    normalized.includes("gateway") ||
    normalized.includes("mikrotik") ||
    normalized.includes("deco") ||
    normalized.includes("archer") ||
    normalized.includes("er605") ||
    normalized.includes("udm") ||
    normalized.includes("dream")
  ) {
    addScore("router", 56, "nome compatível com roteador");
  }
  if (openPorts.includes(8728) || openPorts.includes(8729) || openPorts.includes(8291)) {
    addScore("router", 74, "serviços típicos de MikroTik");
  }
  if ((openPorts.includes(53) && (openPorts.includes(80) || openPorts.includes(443))) || isLikelyGatewayIp) {
    addScore("router", 34, "combinação de gateway e serviços de borda");
  }
  if (vendorHint.includes("mikrotik") || vendorHint.includes("tp-link") || vendorHint.includes("ubiquiti")) {
    addScore("router", 22, `fabricante ${input.vendorHint}`);
  }

  if (
    normalized.includes("switch") ||
    normalized.includes("cbs") ||
    normalized.includes("crs") ||
    normalized.includes("sg2") ||
    normalized.includes("poe")
  ) {
    addScore("switch", 56, "nome compatível com switch");
  }
  if (vendorHint.includes("mikrotik") && normalized.includes("crs")) {
    addScore("switch", 30, "linha CRS da MikroTik");
  }

  if (
    normalized.includes("ap") ||
    normalized.includes("wifi") ||
    normalized.includes("unifi") ||
    normalized.includes("eap") ||
    normalized.includes("mesh")
  ) {
    addScore("wifi", 58, "nome compatível com Wi-Fi/AP");
  }
  if (vendorHint.includes("ubiquiti") || vendorHint.includes("tp-link")) {
    addScore("wifi", 12, `fabricante ${input.vendorHint}`);
  }

  if (
    normalized.includes("forti") ||
    normalized.includes("firewall") ||
    normalized.includes("pfsense") ||
    normalized.includes("opnsense")
  ) {
    addScore("firewall", 70, "nome compatível com firewall");
  }

  if (
    normalized.includes("srv") ||
    normalized.includes("server") ||
    normalized.includes("nas") ||
    normalized.includes("synology") ||
    normalized.includes("qnap")
  ) {
    addScore("server", 62, "nome compatível com servidor/NAS");
  }
  if (openPorts.includes(445) || openPorts.includes(5000) || openPorts.includes(32400)) {
    addScore("server", 28, "serviços comuns de servidor/NAS");
  }

  if (openPorts.includes(3389)) {
    addScore("computer", 22, "RDP aberto");
  }
  if (openPorts.includes(80) || openPorts.includes(443)) {
    addScore("computer", 14, "painel web disponível");
  }
  if (serviceHints.length > 0) {
    addScore("computer", 6, `serviços visíveis: ${serviceHints.slice(0, 2).join(", ")}`);
  }

  const ranking = [...scores.entries()].sort((left, right) => right[1] - left[1]);
  const [typeHint, bestScore] = ranking[0] ?? ["computer", 12];
  const secondScore = ranking[1]?.[1] ?? 0;
  const profileConfidence = calculateConfidence(bestScore, secondScore);
  const topReasons = (reasons.get(typeHint) ?? []).slice(0, 2);
  const summaryParts = [...topReasons];
  if (serviceHints.length > 0) {
    summaryParts.push(`serviços: ${serviceHints.join(", ")}`);
  }

  return {
    typeHint,
    profileConfidence,
    profileSummary: summaryParts.join(". "),
    serviceHints,
    suggestedLabel: buildSuggestedLabel(typeHint, input.hostname, input.vendorHint),
  };
}

async function collectMdns(timeoutMs: number) {
  return new Promise<Map<string, { hostname?: string; source: string }>>((resolve) => {
    const bonjour = new Bonjour();
    const discovered = new Map<string, { hostname?: string; source: string }>();
    const serviceTypes = ["http", "https", "workstation", "ssh", "ipp", "printer"];
    const browsers = serviceTypes.map((type) =>
      bonjour.find({ type }, (service) => {
        for (const address of service.addresses ?? []) {
          if (/^\d+\.\d+\.\d+\.\d+$/.test(address)) {
            discovered.set(address, {
              hostname: service.host || service.name,
              source: `mDNS:${service.type}`,
            });
          }
        }
      }),
    );

    setTimeout(() => {
      browsers.forEach((browser) => browser.stop());
      bonjour.destroy();
      resolve(discovered);
    }, timeoutMs);
  });
}

export function getInterfaceSuggestions(): NetworkInterfaceSuggestion[] {
  const interfaces = networkInterfaces();
  const suggestions: NetworkInterfaceSuggestion[] = [];

  Object.entries(interfaces).forEach(([name, items]) => {
    items?.forEach((item) => {
      if (item.family !== "IPv4" || item.internal) {
        return;
      }
      const score = getInterfaceScore(name, item.address, item.mac);
      suggestions.push({
        name,
        address: item.address,
        netmask: item.netmask,
        cidr: `${item.address}/${netmaskToPrefix(item.netmask)}`,
        kind: isLikelyVirtualInterface(name) ? "virtual" : "physical",
        score,
      });
    });
  });

  suggestions.sort((left, right) => {
    const scoreDelta = (right.score ?? 0) - (left.score ?? 0);
    if (scoreDelta !== 0) {
      return scoreDelta;
    }
    return left.name.localeCompare(right.name);
  });

  return suggestions.map((item, index) => ({
    ...item,
    isRecommended: index === 0,
  }));
}

export async function scanNetwork(options: {
  cidr: string;
  timeoutMs: number;
  includeMdns: boolean;
  maxHosts?: number;
}) {
  const hosts = cidrRange(options.cidr, options.maxHosts ?? 256);
  const mdnsResults = options.includeMdns ? await collectMdns(Math.min(options.timeoutMs * 3, 3000)) : new Map();
  const now = new Date().toISOString();
  const pingResults = new Map<string, boolean>();

  const concurrency = 18;
  let cursor = 0;

  async function worker() {
    while (cursor < hosts.length) {
      const index = cursor;
      cursor += 1;
      const ipAddress = hosts[index];
      const reachable = await pingHost(ipAddress, options.timeoutMs);
      pingResults.set(ipAddress, reachable);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const arpTable = await getArpTable();
  const devices: ScanDevice[] = [];

  for (const ipAddress of hosts) {
    const reachable = pingResults.get(ipAddress) ?? false;
    if (!reachable && !arpTable.has(ipAddress) && !mdnsResults.has(ipAddress)) {
      continue;
    }

    const hostname = mdnsResults.get(ipAddress)?.hostname ?? (await reverseLookup(ipAddress));
    const mdnsSource = mdnsResults.get(ipAddress)?.source;
    const macAddress = arpTable.get(ipAddress);
    const vendorHint = getVendorHint(macAddress);
    const openPorts = reachable
      ? await probeCommonPorts(ipAddress, Math.min(Math.max(120, options.timeoutMs / 2), 250))
      : [];
    const profile = inferDeviceProfile({ ipAddress, hostname, mdnsSource, openPorts, vendorHint });
    const sources = new Set<string>(reachable ? ["ping"] : []);
    if (macAddress) sources.add("arp");
    if (mdnsResults.has(ipAddress)) sources.add(mdnsResults.get(ipAddress)?.source ?? "mDNS");
    if (openPorts.length > 0) {
      sources.add(`ports:${openPorts.join(",")}`);
    }

    devices.push({
      id: randomUUID(),
      ipAddress,
      hostname,
      macAddress,
      vendorHint,
      typeHint: profile.typeHint,
      profileConfidence: profile.profileConfidence,
      profileSummary: profile.profileSummary,
      suggestedLabel: profile.suggestedLabel,
      openPorts,
      serviceHints: profile.serviceHints,
      discoverySources: [...sources],
      lastSeen: now,
      reachable,
    });
  }

  return devices.sort((left, right) => ipToInt(left.ipAddress) - ipToInt(right.ipAddress));
}
