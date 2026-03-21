import type { DiagramDocument, LocalVersionSnapshot } from "../types";

interface StoredDraftRecord {
  workspaceKey: string;
  currentProjectId?: string;
  draftSessionId: string;
  projectName: string;
  savedAt: string;
  document: DiagramDocument;
}

const DRAFT_PREFIX = "netchart.local-draft";
const VERSIONS_PREFIX = "netchart.local-versions";
const LAST_WORKSPACE_KEY = "netchart.last-workspace";
const MAX_LOCAL_VERSIONS = 8;

function readJson<T>(key: string) {
  const raw = localStorage.getItem(key);
  if (!raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

export function buildWorkspaceKey(currentProjectId: string | undefined, draftSessionId: string) {
  return currentProjectId ? `project:${currentProjectId}` : `draft:${draftSessionId}`;
}

export function loadDraftRecord(workspaceKey: string) {
  return readJson<StoredDraftRecord>(`${DRAFT_PREFIX}:${workspaceKey}`);
}

export function saveDraftRecord(record: StoredDraftRecord) {
  localStorage.setItem(`${DRAFT_PREFIX}:${record.workspaceKey}`, JSON.stringify(record));
  localStorage.setItem(LAST_WORKSPACE_KEY, JSON.stringify(record));
}

export function loadLastWorkspace() {
  return readJson<StoredDraftRecord>(LAST_WORKSPACE_KEY);
}

export function loadVersionSnapshots(workspaceKey: string) {
  return readJson<LocalVersionSnapshot[]>(`${VERSIONS_PREFIX}:${workspaceKey}`) ?? [];
}

export function saveVersionSnapshot(workspaceKey: string, snapshot: LocalVersionSnapshot) {
  const current = loadVersionSnapshots(workspaceKey);
  const next = [snapshot, ...current].slice(0, MAX_LOCAL_VERSIONS);
  localStorage.setItem(`${VERSIONS_PREFIX}:${workspaceKey}`, JSON.stringify(next));
  return next;
}

export function migrateWorkspaceStorage(fromWorkspaceKey: string, toWorkspaceKey: string) {
  if (fromWorkspaceKey === toWorkspaceKey) {
    return;
  }

  const draft = loadDraftRecord(fromWorkspaceKey);
  const versions = loadVersionSnapshots(fromWorkspaceKey);

  if (draft) {
    localStorage.setItem(
      `${DRAFT_PREFIX}:${toWorkspaceKey}`,
      JSON.stringify({
        ...draft,
        workspaceKey: toWorkspaceKey,
      }),
    );
    localStorage.removeItem(`${DRAFT_PREFIX}:${fromWorkspaceKey}`);
  }

  if (versions.length > 0) {
    localStorage.setItem(`${VERSIONS_PREFIX}:${toWorkspaceKey}`, JSON.stringify(versions));
    localStorage.removeItem(`${VERSIONS_PREFIX}:${fromWorkspaceKey}`);
  }
}
