import { randomUUID } from "node:crypto";
import { db } from "../db.js";
import { appConfig } from "../config.js";
import { decryptSecret, encryptSecret } from "../utils/crypto.js";
import type {
  DiagramDocument,
  DiagramNode,
  ProjectRecord,
} from "../types.js";

interface DbProjectRow {
  id: string;
  name: string;
  description: string;
  document: string;
  created_at: string;
  updated_at: string;
}

function cloneProfile(profile: DiagramDocument["customDeviceProfiles"][number]) {
  return {
    ...profile,
    brandSuggestions: [...(profile.brandSuggestions ?? [])],
    modelSuggestions: [...(profile.modelSuggestions ?? [])],
    brandModels: profile.brandModels
      ? Object.fromEntries(
          Object.entries(profile.brandModels).map(([brand, models]) => [brand, [...models]]),
        )
      : undefined,
  };
}

function cloneNode(node: DiagramNode): DiagramNode {
  return {
    ...node,
    data: {
      ...node.data,
      credentials: node.data.credentials
        ? {
            username: node.data.credentials.username,
            password: node.data.credentials.password,
          }
        : undefined,
      runtime: node.data.runtime ? { ...node.data.runtime } : undefined,
      inputPorts: node.data.inputPorts,
      outputPorts: node.data.outputPorts,
      icon:
        node.data.icon.kind === "custom"
          ? { ...node.data.icon }
          : { kind: "preset", value: node.data.icon.value },
    },
  };
}

function encryptDocument(document: DiagramDocument): DiagramDocument {
  return {
    ...document,
    metadata: {
      ...document.metadata,
      showLegend: document.metadata.showLegend ?? true,
    },
    customDeviceProfiles: (document.customDeviceProfiles ?? []).map((profile) => cloneProfile(profile)),
    customIcons: document.customIcons.map((icon) => ({ ...icon })),
    viewport: { ...document.viewport },
    edges: document.edges.map((edge) => ({
      ...edge,
      style: edge.style ? { ...edge.style } : undefined,
      data: edge.data ? { ...edge.data } : undefined,
    })),
    nodes: document.nodes.map((node) => {
      const next = cloneNode(node);
      if (next.data.credentials?.username) {
        next.data.credentials.username = encryptSecret(
          next.data.credentials.username,
          appConfig.secretKey,
        );
      }
      if (next.data.credentials?.password) {
        next.data.credentials.password = encryptSecret(
          next.data.credentials.password,
          appConfig.secretKey,
        );
      }
      return next;
    }),
  };
}

function decryptDocument(document: DiagramDocument): DiagramDocument {
  return {
    ...document,
    metadata: {
      ...document.metadata,
      showLegend: document.metadata.showLegend ?? true,
    },
    customDeviceProfiles: (document.customDeviceProfiles ?? []).map((profile) => cloneProfile(profile)),
    customIcons: document.customIcons.map((icon) => ({ ...icon })),
    viewport: { ...document.viewport },
    edges: document.edges.map((edge) => ({
      ...edge,
      style: edge.style ? { ...edge.style } : undefined,
      data: edge.data ? { ...edge.data } : undefined,
    })),
    nodes: document.nodes.map((node) => {
      const next = cloneNode(node);
      if (next.data.credentials?.username) {
        next.data.credentials.username = decryptSecret(
          next.data.credentials.username,
          appConfig.secretKey,
        );
      }
      if (next.data.credentials?.password) {
        next.data.credentials.password = decryptSecret(
          next.data.credentials.password,
          appConfig.secretKey,
        );
      }
      return next;
    }),
  };
}

function mapRow(row: DbProjectRow): ProjectRecord {
  const document = decryptDocument(JSON.parse(row.document) as DiagramDocument);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    document,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listProjects() {
  const rows = db
    .prepare(
      "SELECT id, name, description, document, created_at, updated_at FROM projects ORDER BY datetime(updated_at) DESC",
    )
    .all() as DbProjectRow[];

  return rows.map(mapRow);
}

export function getProject(id: string) {
  const row = db
    .prepare(
      "SELECT id, name, description, document, created_at, updated_at FROM projects WHERE id = ?",
    )
    .get(id) as DbProjectRow | undefined;

  return row ? mapRow(row) : null;
}

export function getProjectForView(id: string) {
  const project = getProject(id);
  if (!project) {
    return null;
  }

  return {
    ...project,
    document: {
      ...project.document,
      metadata: { ...project.document.metadata },
      viewport: { ...project.document.viewport },
      customDeviceProfiles: (project.document.customDeviceProfiles ?? []).map((profile) =>
        cloneProfile(profile),
      ),
      customIcons: project.document.customIcons.map((icon) => ({ ...icon })),
      edges: project.document.edges.map((edge) => ({
        ...edge,
        style: edge.style ? { ...edge.style } : undefined,
        data: edge.data ? { ...edge.data } : undefined,
      })),
      nodes: project.document.nodes.map((node) => {
        const next = cloneNode(node);
        next.data.credentials = undefined;
        return next;
      }),
    },
  };
}

export function upsertProject(input: {
  id?: string;
  name: string;
  description?: string;
  document: DiagramDocument;
}) {
  const now = new Date().toISOString();
  const id = input.id ?? randomUUID();
  const encryptedDocument = encryptDocument({
    ...input.document,
    metadata: {
      ...input.document.metadata,
      name: input.name,
      lastSavedAt: now,
    },
  });

  const existing = getProject(id);

  if (existing) {
    db.prepare(
      `
        UPDATE projects
        SET name = @name,
            description = @description,
            document = @document,
            updated_at = @updatedAt
        WHERE id = @id
      `,
    ).run({
      id,
      name: input.name,
      description: input.description ?? "",
      document: JSON.stringify(encryptedDocument),
      updatedAt: now,
    });
  } else {
    db.prepare(
      `
        INSERT INTO projects (id, name, description, document, created_at, updated_at)
        VALUES (@id, @name, @description, @document, @createdAt, @updatedAt)
      `,
    ).run({
      id,
      name: input.name,
      description: input.description ?? "",
      document: JSON.stringify(encryptedDocument),
      createdAt: now,
      updatedAt: now,
    });
  }

  return getProject(id);
}

export function deleteProject(id: string) {
  return db.prepare("DELETE FROM projects WHERE id = ?").run(id);
}

export function ensureSeedProject() {
  const countRow = db.prepare("SELECT COUNT(*) AS count FROM projects").get() as { count: number };
  if (countRow.count > 0) {
    return;
  }

  const document: DiagramDocument = {
    metadata: {
      name: "Escritório Inicial",
      description: "Exemplo com roteador, switch PoE e dispositivos Wi-Fi.",
      theme: "dark",
      showGrid: true,
      snapToGrid: false,
      showLegend: true,
      lastSavedAt: new Date().toISOString(),
    },
    viewport: {
      x: 0,
      y: 0,
      zoom: 0.9,
    },
    customIcons: [],
    customDeviceProfiles: [],
    nodes: [
      {
        id: "router-1",
        type: "deviceNode",
        position: { x: 220, y: 160 },
        data: {
          label: "Gateway Principal",
          deviceType: "router",
          brand: "MikroTik",
          model: "hAP ax3",
          location: "Rack do escritÃ³rio",
          ipAddress: "192.168.10.1",
          macAddress: "74:4D:28:10:AB:01",
          operatingSystem: "RouterOS",
          firmwareVersion: "7.15",
          status: "active",
          notes: "DHCP e firewall padrão.",
          fillColor: "#10283f",
          accentColor: "#53d1b6",
          icon: { kind: "preset", value: "router" },
          showLabel: true,
          inputPorts: 1,
          outputPorts: 1,
          subnet: "192.168.10.0/24",
          credentials: {
            username: "admin",
            password: "demo",
          },
        },
      },
      {
        id: "switch-1",
        type: "deviceNode",
        position: { x: 520, y: 160 },
        data: {
          label: "Switch PoE",
          deviceType: "switch",
          brand: "TP-Link",
          model: "TL-SG2210MP",
          location: "Rack do escritÃ³rio",
          ipAddress: "192.168.10.2",
          macAddress: "30:B5:C2:7F:11:90",
          operatingSystem: "JetStream",
          firmwareVersion: "1.0.8",
          status: "active",
          notes: "VLAN 10 dados / VLAN 20 CFTV.",
          fillColor: "#17304c",
          accentColor: "#7dd3fc",
          icon: { kind: "preset", value: "switch" },
          showLabel: true,
          inputPorts: 1,
          outputPorts: 12,
          groupTag: "core",
        },
      },
      {
        id: "camera-1",
        type: "deviceNode",
        position: { x: 760, y: 80 },
        data: {
          label: "Câmera Entrada",
          deviceType: "camera",
          brand: "Intelbras",
          model: "VIP 1230",
          location: "Entrada da garagem",
          ipAddress: "192.168.20.15",
          macAddress: "84:CF:BF:01:55:AC",
          status: "active",
          notes: "Gravação em NVR local.",
          fillColor: "#221f34",
          accentColor: "#f97316",
          icon: { kind: "preset", value: "camera" },
          showLabel: true,
          inputPorts: 1,
          outputPorts: 0,
          groupTag: "cftv",
        },
      },
      {
        id: "wifi-1",
        type: "deviceNode",
        position: { x: 760, y: 240 },
        data: {
          label: "AP Sala",
          deviceType: "wifi",
          brand: "Ubiquiti",
          model: "U6 Lite",
          location: "Sala",
          ipAddress: "192.168.10.30",
          macAddress: "D8:B3:70:2A:10:EE",
          status: "active",
          notes: "SSID Casa / Visitantes.",
          fillColor: "#142b2b",
          accentColor: "#f4b740",
          icon: { kind: "preset", value: "wifi" },
          showLabel: true,
          inputPorts: 1,
          outputPorts: 0,
          groupTag: "wireless",
        },
      },
    ],
    edges: [
      {
        id: "edge-rs",
        source: "router-1",
        target: "switch-1",
        label: "Trunk 1G",
        type: "smoothstep",
        data: {
          linkType: "ethernet",
          mode: "trunk",
          speed: "1 Gbps",
          cableType: "Cat6",
          sourcePort: "LAN1",
          targetPort: "Gi1/0/1",
          color: "#53d1b6",
        },
      },
      {
        id: "edge-sc",
        source: "switch-1",
        target: "camera-1",
        label: "VLAN 20",
        type: "smoothstep",
        data: {
          linkType: "ethernet",
          mode: "access",
          speed: "100 Mbps",
          cableType: "Cat5e",
          poe: true,
          sourcePort: "Gi1/0/8",
          targetPort: "PoE",
          color: "#53d1b6",
        },
      },
      {
        id: "edge-sw",
        source: "switch-1",
        target: "wifi-1",
        label: "PoE",
        type: "smoothstep",
        data: {
          linkType: "ethernet",
          mode: "access",
          speed: "1 Gbps",
          cableType: "Cat6",
          poe: true,
          sourcePort: "Gi1/0/12",
          targetPort: "WAN",
          color: "#53d1b6",
        },
      },
    ],
  };

  upsertProject({
    name: document.metadata.name,
    description: document.metadata.description,
    document,
  });
}
