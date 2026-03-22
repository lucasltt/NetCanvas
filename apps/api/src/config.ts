import { fileURLToPath } from "node:url";
import path from "node:path";
import { config as loadEnv } from "dotenv";

loadEnv();

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(moduleDir, "..");
const defaultDataDir = path.resolve(appDir, "data");
const defaultWebDistDir = path.resolve(appDir, "..", "web", "dist");

export const appConfig = {
  host: process.env.APP_HOST ?? "0.0.0.0",
  port: Number(process.env.APP_PORT ?? 4000),
  dataDir: path.resolve(process.env.APP_DATA_DIR ?? defaultDataDir),
  webDistDir: path.resolve(process.env.APP_WEB_DIST_DIR ?? defaultWebDistDir),
  secretKey: process.env.APP_SECRET_KEY ?? "netchart-development-key",
  apiToken: process.env.APP_API_TOKEN?.trim() || undefined,
  corsOrigin: process.env.APP_CORS_ORIGIN?.trim() || "*",
};
