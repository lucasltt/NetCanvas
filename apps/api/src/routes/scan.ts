import { Router } from "express";
import { z } from "zod";
import { getInterfaceSuggestions, scanNetwork } from "../services/networkScanner.js";

const router = Router();

router.get("/interfaces", (_request, response) => {
  response.json({
    interfaces: getInterfaceSuggestions(),
  });
});

router.post("/", async (request, response) => {
  const schema = z.object({
    cidr: z.string().min(1),
    timeoutMs: z.number().min(100).max(5000).default(750),
    includeMdns: z.boolean().default(true),
    maxHosts: z.number().min(8).max(512).optional(),
  });

  const parsed = schema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Parâmetros inválidos.", issues: parsed.error.flatten() });
    return;
  }

  try {
    const devices = await scanNetwork(parsed.data);
    response.json({ devices });
  } catch (error) {
    response.status(500).json({
      message: "Não foi possível concluir a varredura de rede.",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

export default router;

