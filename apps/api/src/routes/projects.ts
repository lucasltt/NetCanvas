import { Router } from "express";
import { z } from "zod";
import { deleteProject, getProject, listProjects, upsertProject } from "../services/projectService.js";
import type { DiagramDocument } from "../types.js";

const router = Router();

const iconSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("preset"),
    value: z.string().min(1),
  }),
  z.object({
    kind: z.literal("custom"),
    value: z.string().min(1),
    dataUrl: z.string().min(1),
    mimeType: z.string().min(1),
  }),
]);

const edgeDataSchema = z.object({
  label: z.string().optional(),
  sourcePort: z.string().optional(),
  targetPort: z.string().optional(),
  linkType: z.enum(["ethernet", "fiber", "wifi", "vpn", "serial", "power"]),
  cableType: z.string().optional(),
  speed: z.string().optional(),
  poe: z.boolean().optional(),
  mode: z.enum(["access", "trunk", "uplink", "lan", "wan"]).optional(),
  notes: z.string().optional(),
  color: z.string().optional(),
  animated: z.boolean().optional(),
});

const deviceProfileSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  icon: z.string().min(1),
  fillColor: z.string().min(1),
  accentColor: z.string().min(1),
  brandSuggestions: z.array(z.string()),
  modelSuggestions: z.array(z.string()),
  brandModels: z.record(z.string(), z.array(z.string())).optional(),
  inputPorts: z.number().int().min(0).max(64).optional(),
  outputPorts: z.number().int().min(0).max(64).optional(),
  nodeType: z.enum(["deviceNode", "groupNode"]).optional(),
});

const documentSchema: z.ZodType<DiagramDocument> = z.object({
  metadata: z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    theme: z.enum(["light", "dark"]),
    showGrid: z.boolean(),
    snapToGrid: z.boolean(),
    showLegend: z.boolean().default(true),
    lastSavedAt: z.string().optional(),
  }),
  viewport: z.object({
    x: z.number(),
    y: z.number(),
    zoom: z.number(),
  }),
  customIcons: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      dataUrl: z.string().min(1),
      mimeType: z.string().min(1),
    }),
  ),
  customDeviceProfiles: z.array(deviceProfileSchema).default([]),
  nodes: z.array(
    z.object({
      id: z.string().min(1),
      type: z.string().min(1),
      position: z.object({
        x: z.number(),
        y: z.number(),
      }),
      width: z.number().optional(),
      height: z.number().optional(),
      selected: z.boolean().optional(),
      data: z.object({
        label: z.string().min(1),
        deviceType: z.string().min(1),
        brand: z.string().optional(),
        model: z.string().optional(),
        location: z.string().optional(),
        ipAddress: z.string().optional(),
        macAddress: z.string().optional(),
        operatingSystem: z.string().optional(),
        firmwareVersion: z.string().optional(),
        credentials: z
          .object({
            username: z.string().optional(),
            password: z.string().optional(),
          })
          .optional(),
        status: z.enum(["active", "inactive", "warning", "unknown"]),
        notes: z.string().optional(),
        fillColor: z.string().min(1),
        accentColor: z.string().min(1),
        icon: iconSchema,
        showLabel: z.boolean(),
        inputPorts: z.number().int().min(0).max(64).optional(),
        outputPorts: z.number().int().min(0).max(64).optional(),
        groupTag: z.string().optional(),
        subnet: z.string().optional(),
        connectsViaWifi: z.boolean().optional(),
        actsAsAccessPoint: z.boolean().optional(),
        runtime: z
          .object({
            source: z.string().optional(),
            lastSeen: z.string().optional(),
            reachable: z.boolean().optional(),
            matchedBy: z.enum(["ip", "mac"]).optional(),
            profileConfidence: z.number().optional(),
            services: z.array(z.string()).optional(),
            openPorts: z.array(z.number()).optional(),
          })
          .optional(),
      }),
    }),
  ),
  edges: z.array(
    z.object({
      id: z.string().min(1),
      source: z.string().min(1),
      target: z.string().min(1),
      sourceHandle: z.string().nullable().optional(),
      targetHandle: z.string().nullable().optional(),
      label: z.string().optional(),
      type: z.string().optional(),
      animated: z.boolean().optional(),
      style: z.record(z.string(), z.unknown()).optional(),
      data: edgeDataSchema.optional(),
    }),
  ),
});

const projectSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  document: documentSchema,
});

router.get("/", (_request, response) => {
  response.json({
    projects: listProjects(),
  });
});

router.get("/:id", (request, response) => {
  const project = getProject(request.params.id);
  if (!project) {
    response.status(404).json({ message: "Projeto não encontrado." });
    return;
  }
  response.json({ project });
});

router.post("/", (request, response) => {
  const parsed = projectSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Payload inválido.", issues: parsed.error.flatten() });
    return;
  }

  const project = upsertProject(parsed.data);
  response.status(201).json({ project });
});

router.put("/:id", (request, response) => {
  const parsed = projectSchema.safeParse({ ...request.body, id: request.params.id });
  if (!parsed.success) {
    response.status(400).json({ message: "Payload inválido.", issues: parsed.error.flatten() });
    return;
  }

  const project = upsertProject(parsed.data);
  response.json({ project });
});

router.delete("/:id", (request, response) => {
  const result = deleteProject(request.params.id);
  if (result.changes === 0) {
    response.status(404).json({ message: "Projeto não encontrado." });
    return;
  }
  response.status(204).send();
});

export default router;
