import type { CustomIconAsset, DiagramDocument, LocalVersionSnapshot } from "../types";

interface StoredDraftRecord {
  workspaceKey: string;
  currentProjectId?: string;
  draftSessionId: string;
  projectName: string;
  savedAt: string;
  document: StoredDiagramDocument;
}

interface StoredWorkspacePointer {
  workspaceKey: string;
}

type StoredDiagramDocument = Omit<DiagramDocument, "customIcons"> & {
  customIcons?: CustomIconAsset[];
};

type StoredVersionSnapshot = Omit<LocalVersionSnapshot, "document"> & {
  document: StoredDiagramDocument;
};

const DRAFT_PREFIX = "netchart.local-draft";
const VERSIONS_PREFIX = "netchart.local-versions";
const ICONS_PREFIX = "netchart.local-icons";
const LAST_WORKSPACE_KEY = "netchart.last-workspace";
const MAX_LOCAL_VERSIONS = 8;

function readStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeStorage(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage cleanup failures.
  }
}

function readJson<T>(key: string) {
  const raw = readStorage(key);
  if (!raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

function writeJson(key: string, value: unknown) {
  return writeStorage(key, JSON.stringify(value));
}

function buildIconsKey(workspaceKey: string) {
  return `${ICONS_PREFIX}:${workspaceKey}`;
}

function compactDocument(document: DiagramDocument | StoredDiagramDocument): StoredDiagramDocument {
  return {
    ...document,
    customIcons: [],
  };
}

function loadWorkspaceIcons(workspaceKey: string, inlineIcons?: CustomIconAsset[]) {
  if (inlineIcons && inlineIcons.length > 0) {
    return inlineIcons;
  }

  return readJson<CustomIconAsset[]>(buildIconsKey(workspaceKey)) ?? [];
}

function hydrateDocument(
  workspaceKey: string,
  document: StoredDiagramDocument | DiagramDocument,
): DiagramDocument {
  return {
    ...document,
    customIcons: loadWorkspaceIcons(workspaceKey, document.customIcons),
  };
}

function readStoredVersions(workspaceKey: string) {
  return readJson<StoredVersionSnapshot[]>(`${VERSIONS_PREFIX}:${workspaceKey}`) ?? [];
}

function storeWorkspaceIcons(workspaceKey: string, icons: CustomIconAsset[]) {
  return writeJson(buildIconsKey(workspaceKey), icons);
}

export function buildWorkspaceKey(currentProjectId: string | undefined, draftSessionId: string) {
  return currentProjectId ? `project:${currentProjectId}` : `draft:${draftSessionId}`;
}

export function loadDraftRecord(workspaceKey: string) {
  const raw = readJson<StoredDraftRecord>(`${DRAFT_PREFIX}:${workspaceKey}`);
  if (!raw) {
    return undefined;
  }

  return {
    ...raw,
    document: hydrateDocument(workspaceKey, raw.document),
  };
}

export function saveDraftRecord(record: {
  workspaceKey: string;
  currentProjectId?: string;
  draftSessionId: string;
  projectName: string;
  savedAt: string;
  document: DiagramDocument;
}) {
  const draftKey = `${DRAFT_PREFIX}:${record.workspaceKey}`;
  const versionsKey = `${VERSIONS_PREFIX}:${record.workspaceKey}`;
  const draftRecord: StoredDraftRecord = {
    ...record,
    document: compactDocument(record.document),
  };

  storeWorkspaceIcons(record.workspaceKey, record.document.customIcons);

  let saved = writeJson(draftKey, draftRecord);
  if (!saved) {
    removeStorage(versionsKey);
    saved = writeJson(draftKey, draftRecord);
  }

  if (saved) {
    writeJson(LAST_WORKSPACE_KEY, { workspaceKey: record.workspaceKey } satisfies StoredWorkspacePointer);
  }

  return saved;
}

export function loadLastWorkspace() {
  const raw = readJson<StoredWorkspacePointer | StoredDraftRecord>(LAST_WORKSPACE_KEY);
  if (!raw) {
    return undefined;
  }

  if ("document" in raw) {
    return {
      ...raw,
      document: hydrateDocument(raw.workspaceKey, raw.document),
    };
  }

  return loadDraftRecord(raw.workspaceKey);
}

export function loadVersionSnapshots(workspaceKey: string) {
  return readStoredVersions(workspaceKey).map((snapshot) => ({
    ...snapshot,
    document: hydrateDocument(workspaceKey, snapshot.document),
  }));
}

export function saveVersionSnapshot(workspaceKey: string, snapshot: LocalVersionSnapshot) {
  storeWorkspaceIcons(workspaceKey, snapshot.document.customIcons);

  const current = readStoredVersions(workspaceKey).map((item) => ({
    ...item,
    document: compactDocument(item.document),
  }));

  let next: StoredVersionSnapshot[] = [
    {
      ...snapshot,
      document: compactDocument(snapshot.document),
    },
    ...current,
  ].slice(0, MAX_LOCAL_VERSIONS);

  const storageKey = `${VERSIONS_PREFIX}:${workspaceKey}`;
  while (next.length > 0 && !writeJson(storageKey, next)) {
    next = next.slice(0, -1);
  }

  if (next.length === 0) {
    removeStorage(storageKey);
    return [];
  }

  return next.map((item) => ({
    ...item,
    document: hydrateDocument(workspaceKey, item.document),
  }));
}

export function migrateWorkspaceStorage(fromWorkspaceKey: string, toWorkspaceKey: string) {
  if (fromWorkspaceKey === toWorkspaceKey) {
    return;
  }

  const draft = loadDraftRecord(fromWorkspaceKey);
  const versions = loadVersionSnapshots(fromWorkspaceKey);

  if (draft) {
    saveDraftRecord({
      ...draft,
      workspaceKey: toWorkspaceKey,
    });
    removeStorage(`${DRAFT_PREFIX}:${fromWorkspaceKey}`);
  }

  if (versions.length > 0) {
    const next: StoredVersionSnapshot[] = versions.map((item) => ({
      ...item,
      document: compactDocument(item.document),
    }));
    writeJson(`${VERSIONS_PREFIX}:${toWorkspaceKey}`, next);
    removeStorage(`${VERSIONS_PREFIX}:${fromWorkspaceKey}`);
  }

  const icons = loadWorkspaceIcons(fromWorkspaceKey);
  if (icons.length > 0) {
    storeWorkspaceIcons(toWorkspaceKey, icons);
  }

  removeStorage(buildIconsKey(fromWorkspaceKey));
  writeJson(LAST_WORKSPACE_KEY, { workspaceKey: toWorkspaceKey } satisfies StoredWorkspacePointer);
}
