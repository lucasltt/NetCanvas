import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { appConfig } from "./config.js";
import projectsRouter from "./routes/projects.js";
import publicRouter from "./routes/public.js";
import scanRouter from "./routes/scan.js";
import { ensureSeedProject } from "./services/projectService.js";

const app = express();

app.use(
  cors({
    origin: appConfig.corsOrigin,
  }),
);
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/public", publicRouter);

app.use("/api", (request, response, next) => {
  if (!appConfig.apiToken) {
    next();
    return;
  }

  const authHeader = request.headers.authorization;
  if (authHeader === `Bearer ${appConfig.apiToken}`) {
    next();
    return;
  }

  response.status(401).json({
    message: "A API está protegida por token. Envie Authorization: Bearer <token>.",
  });
});

app.use("/api/projects", projectsRouter);
app.use("/api/scan", scanRouter);
app.use("/api", (_request, response) => {
  response.status(404).json({
    message: "Rota da API não encontrada.",
  });
});

if (fs.existsSync(appConfig.webDistDir)) {
  const indexFile = path.join(appConfig.webDistDir, "index.html");
  app.use(express.static(appConfig.webDistDir));
  app.get("*", (request, response, next) => {
    if (request.path.startsWith("/api")) {
      next();
      return;
    }

    response.sendFile(indexFile);
  });
}

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  response.status(500).json({
    message: "Erro interno do servidor.",
    detail: error instanceof Error ? error.message : String(error),
  });
});

ensureSeedProject();

app.listen(appConfig.port, appConfig.host, () => {
  console.log(`NetCanvas API em http://${appConfig.host}:${appConfig.port}`);
});
