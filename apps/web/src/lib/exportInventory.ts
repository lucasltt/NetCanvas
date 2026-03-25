import { jsPDF } from "jspdf";
import { findCatalogEntry, type DeviceCatalogEntry } from "./deviceCatalog";
import { getEffectiveStatus } from "./diagramAnalytics";
import type { DiagramNode } from "../types";

interface InventoryRow {
  name: string;
  type: string;
  brand: string;
  model: string;
  ip: string;
  mac: string;
  location: string;
  status: string;
  groupTag: string;
  subnet: string;
  lastSeen: string;
}

interface InventoryExportOptions {
  title: string;
  formatDateTime(value?: string): string;
  t(key: string, params?: Record<string, string | number>): string;
  catalogEntries?: DeviceCatalogEntry[];
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function mapStatusLabel(node: DiagramNode, t: InventoryExportOptions["t"]) {
  const status = getEffectiveStatus(node);
  if (status === "active") {
    return t("common.active");
  }
  if (status === "inactive") {
    return t("common.inactive");
  }
  if (status === "warning") {
    return t("common.warning");
  }
  return t("common.unknown");
}

function buildInventoryRows(nodes: DiagramNode[], options: InventoryExportOptions) {
  return nodes
    .filter((node) => node.type !== "groupNode")
    .map<InventoryRow>((node) => ({
      name: node.data.label,
      type: findCatalogEntry(node.data.deviceType, options.catalogEntries).label,
      brand: node.data.brand ?? "",
      model: node.data.model ?? "",
      ip: node.data.ipAddress ?? "",
      mac: node.data.macAddress ?? "",
      location: node.data.location ?? "",
      status: mapStatusLabel(node, options.t),
      groupTag: node.data.groupTag ?? "",
      subnet: node.data.subnet ?? "",
      lastSeen: node.data.runtime?.lastSeen ? options.formatDateTime(node.data.runtime.lastSeen) : "",
    }))
    .sort((left, right) => left.name.localeCompare(right.name, "pt-BR"));
}

export function exportInventoryCsv(
  nodes: DiagramNode[],
  filename: string,
  options: InventoryExportOptions,
) {
  const rows = buildInventoryRows(nodes, options);
  const headers = [
    options.t("inventory.columns.name"),
    options.t("inventory.columns.type"),
    options.t("inventory.columns.brand"),
    options.t("inventory.columns.model"),
    options.t("inventory.columns.ip"),
    options.t("inventory.columns.mac"),
    options.t("inventory.columns.location"),
    options.t("inventory.columns.status"),
    options.t("inventory.columns.groupTag"),
    options.t("inventory.columns.subnet"),
    options.t("inventory.columns.lastSeen"),
  ];

  const csv = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        row.name,
        row.type,
        row.brand,
        row.model,
        row.ip,
        row.mac,
        row.location,
        row.status,
        row.groupTag,
        row.subnet,
        row.lastSeen,
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ].join("\n");

  downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), filename);
}

export function exportInventoryPdf(
  nodes: DiagramNode[],
  filename: string,
  options: InventoryExportOptions,
) {
  const rows = buildInventoryRows(nodes, options);
  const pdf = new jsPDF({
    unit: "pt",
    format: "a4",
  });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 40;
  const contentWidth = pageWidth - marginX * 2;
  let y = 48;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text(options.title, marginX, y);
  y += 22;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(
    options.t("inventory.generatedAt", {
      date: options.formatDateTime(new Date().toISOString()),
    }),
    marginX,
    y,
  );
  y += 22;

  for (const row of rows) {
    const lines = [
      `${row.name} · ${row.type} · ${row.status}`,
      `${options.t("inventory.columns.ip")}: ${row.ip || "-"} | ${options.t("inventory.columns.mac")}: ${row.mac || "-"}`,
      `${options.t("inventory.columns.location")}: ${row.location || "-"} | ${options.t("inventory.columns.groupTag")}: ${row.groupTag || "-"}`,
      `${options.t("inventory.columns.brand")}: ${row.brand || "-"} | ${options.t("inventory.columns.model")}: ${row.model || "-"}`,
      `${options.t("inventory.columns.subnet")}: ${row.subnet || "-"} | ${options.t("inventory.columns.lastSeen")}: ${row.lastSeen || "-"}`,
    ].flatMap((line) => pdf.splitTextToSize(line, contentWidth));

    const blockHeight = lines.length * 13 + 16;
    if (y + blockHeight > pageHeight - 40) {
      pdf.addPage();
      y = 48;
    }

    pdf.setDrawColor(83, 209, 182);
    pdf.roundedRect(marginX, y - 12, contentWidth, blockHeight, 12, 12, "S");
    pdf.text(lines, marginX + 12, y + 4);
    y += blockHeight + 12;
  }

  pdf.save(filename);
}
