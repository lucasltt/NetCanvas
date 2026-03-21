import { toPng, toSvg } from "html-to-image";
import { jsPDF } from "jspdf";
import type { DiagramDocument } from "../types";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

export async function exportToPng(element: HTMLElement, filename: string) {
  const dataUrl = await toPng(element, {
    backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--canvas-bg"),
    pixelRatio: 2,
  });
  downloadDataUrl(dataUrl, filename);
}

export async function exportToSvg(element: HTMLElement, filename: string) {
  const dataUrl = await toSvg(element, {
    backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--canvas-bg"),
  });
  downloadDataUrl(dataUrl, filename);
}

export async function exportToPdf(element: HTMLElement, filename: string) {
  const dataUrl = await toPng(element, {
    backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--canvas-bg"),
    pixelRatio: 2,
  });

  const image = new Image();
  image.src = dataUrl;
  await image.decode();

  const pdf = new jsPDF({
    orientation: image.width > image.height ? "landscape" : "portrait",
    unit: "px",
    format: [image.width, image.height],
  });
  pdf.addImage(dataUrl, "PNG", 0, 0, image.width, image.height);
  pdf.save(filename);
}

export function exportToJson(documentState: DiagramDocument, filename: string) {
  const redacted = {
    ...documentState,
    nodes: documentState.nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        credentials: node.data.credentials
          ? {
              username: node.data.credentials.username ? "[redacted]" : "",
              password: node.data.credentials.password ? "[redacted]" : "",
            }
          : undefined,
      },
    })),
  };
  downloadBlob(new Blob([JSON.stringify(redacted, null, 2)], { type: "application/json" }), filename);
}

