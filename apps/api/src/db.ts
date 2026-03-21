import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { appConfig } from "./config.js";

fs.mkdirSync(appConfig.dataDir, { recursive: true });

const dbPath = path.join(appConfig.dataDir, "netchart.sqlite");
export const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    document TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

