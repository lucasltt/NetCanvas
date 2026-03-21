import express from "express";
import cors from "cors";
import { appConfig } from "./config.js";
import projectsRouter from "./routes/projects.js";
import scanRouter from "./routes/scan.js";
import { ensureSeedProject } from "./services/projectService.js";

const app = express();

app.use(
  cors({
    origin: appConfig.corsOrigin,
  }),
);
app.use(express.json({ limit: "10mb" }));

app.use((request, response, next) => {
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

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/projects", projectsRouter);
app.use("/api/scan", scanRouter);

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  response.status(500).json({
    message: "Erro interno do servidor.",
    detail: error instanceof Error ? error.message : String(error),
  });
});

ensureSeedProject();

app.listen(appConfig.port, appConfig.host, () => {
  console.log(`NetChart API em http://${appConfig.host}:${appConfig.port}`);
});
