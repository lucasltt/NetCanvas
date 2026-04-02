import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  ReactFlowProvider,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type OnSelectionChangeParams,
  type ReactFlowInstance,
} from "@xyflow/react";
import {
  deleteProject,
  fetchInterfaces,
  fetchProjects,
  getStoredApiToken,
  runScan,
  saveProject,
  setStoredApiToken,
} from "./api/client";
import { BulkPropertiesPanel, type BulkNodeUpdateDraft } from "./components/BulkPropertiesPanel";
import { ConnectionPropertiesPanel } from "./components/ConnectionPropertiesPanel";
import { DiagramCanvas } from "./components/DiagramCanvas";
import { PropertiesPanel } from "./components/PropertiesPanel";
import { ReadonlyProjectView } from "./components/ReadonlyProjectView";
import { Sidebar } from "./components/Sidebar";
import { Toolbar } from "./components/Toolbar";
import { createDefaultEdgeData, decorateEdge } from "./lib/edgePresentation";
import { exportInventoryCsv, exportInventoryPdf } from "./lib/exportInventory";
import { createId } from "./lib/ids";
import { useI18n } from "./i18n/provider";
import {
  buildNodeFromCatalog,
  buildNodeFromScan,
  calculateDeviceNodeHeight,
  createBlankDocument,
  deviceCatalog as baseDeviceCatalog,
  findCatalogEntry,
  getDefaultBrandAndModel,
  getDeviceCatalog,
  normalizeDeviceProfile,
  normalizeDiagramDocument,
  sanitizeImportedDocument,
} from "./lib/deviceCatalog";
import { hasActiveFilters, matchesNodeFilters, summarizeDiagram } from "./lib/diagramAnalytics";
import { exportToJson, exportToPdf, exportToPng, exportToSvg } from "./lib/exportDiagram";
import { autoLayout } from "./lib/layout";
import {
  buildWorkspaceKey,
  loadDraftRecord,
  loadLastWorkspace,
  loadVersionSnapshots,
  migrateWorkspaceStorage,
  saveDraftRecord,
  saveVersionSnapshot,
} from "./lib/projectDrafts";
import type {
  AutoLayoutMode,
  DiagramDocument,
  DiagramEdge,
  DiagramEdgeData,
  DiagramNode,
  DiagramNodeData,
  FlashMessage,
  DeviceProfile,
  LocalVersionSnapshot,
  MonitorSettings,
  SavedProject,
  ScanDevice,
  ScanOptions,
  SearchFilters,
  SidebarTab,
} from "./types";
import "./styles.css";

interface UndoState {
  past: DiagramDocument[];
  present: DiagramDocument;
  future: DiagramDocument[];
}

const defaultSearchFilters: SearchFilters = {
  query: "",
  deviceType: "",
  status: "all",
  location: "",
  brand: "",
};

const defaultMonitorSettings: MonitorSettings = {
  enabled: false,
  intervalSec: 45,
  syncIpByMac: true,
};

const APP_VERSION = "v0.2.0";
const BLANK_DOCUMENT_NAME = createBlankDocument().metadata.name;

function getProjectViewPath(projectId: string) {
  return `/view/${encodeURIComponent(projectId)}`;
}

function resolveReadonlyProjectId() {
  if (typeof window === "undefined") {
    return undefined;
  }

  const match = window.location.pathname.match(/^\/view\/([^/]+)\/?$/);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

async function copyTextToClipboard(value: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "absolute";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

function useUndoableDocument(initialDocument: DiagramDocument) {
  const [state, setState] = useState<UndoState>({
    past: [],
    present: initialDocument,
    future: [],
  });

  const mutate = useCallback(
    (updater: (current: DiagramDocument) => DiagramDocument, recordHistory = false) => {
      setState((current) => {
        const nextPresent = updater(current.present);
        if (!recordHistory) {
          return { ...current, present: nextPresent };
        }

        return {
          past: [...current.past, structuredClone(current.present)].slice(-60),
          present: nextPresent,
          future: [],
        };
      });
    },
    [],
  );

  const replace = useCallback((next: DiagramDocument, recordHistory = false) => {
    setState((current) =>
      recordHistory
        ? {
            past: [...current.past, structuredClone(current.present)].slice(-60),
            present: next,
            future: [],
          }
        : { ...current, present: next },
    );
  }, []);

  const pushSnapshot = useCallback((snapshot: DiagramDocument) => {
    setState((current) => ({
      past: [...current.past, structuredClone(snapshot)].slice(-60),
      present: current.present,
      future: [],
    }));
  }, []);

  const undo = useCallback(() => {
    setState((current) => {
      const previous = current.past.at(-1);
      if (!previous) {
        return current;
      }

      return {
        past: current.past.slice(0, -1),
        present: previous,
        future: [structuredClone(current.present), ...current.future].slice(0, 60),
      };
    });
  }, []);

  const redo = useCallback(() => {
    setState((current) => {
      const next = current.future[0];
      if (!next) {
        return current;
      }

      return {
        past: [...current.past, structuredClone(current.present)].slice(-60),
        present: next,
        future: current.future.slice(1),
      };
    });
  }, []);

  return {
    diagram: state.present,
    mutate,
    replace,
    pushSnapshot,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}

function normalizeMacAddress(macAddress?: string) {
  return macAddress?.replace(/-/g, ":").toUpperCase();
}

function hasMeaningfulDiagramContent(document: DiagramDocument) {
  return (
    document.nodes.length > 0 ||
    document.edges.length > 0 ||
    document.customIcons.length > 0 ||
    document.metadata.name !== BLANK_DOCUMENT_NAME
  );
}

function createVersionLabel(
  projectName: string,
  savedAt: string,
  formatDateTime: (value?: string) => string,
  t: (key: string, params?: Record<string, string | number>) => string,
  kind: "auto" | "manual" = "auto",
) {
  const dateLabel = formatDateTime(savedAt);
  return t(kind === "manual" ? "app.manualSaveVersion" : "app.autoSaveVersion", {
    project: projectName,
    date: dateLabel,
  });
}

function formatSavedLabel(
  lastSavedAt: string | undefined,
  lastAutoSavedAt: string | undefined,
  formatDateTime: (value?: string) => string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  if (lastSavedAt) {
    return t("app.lastSaved", { date: formatDateTime(lastSavedAt) });
  }

  if (lastAutoSavedAt) {
    return t("app.localDraft", { date: formatDateTime(lastAutoSavedAt) });
  }

  return t("common.notSavedYet");
}

function parseTimestamp(value?: string) {
  if (!value) {
    return undefined;
  }

  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : undefined;
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function applyNodeChangesSafely(
  changes: NodeChange<DiagramNode>[],
  currentNodes: DiagramNode[],
) {
  const nodeById = new Map(currentNodes.map((node) => [node.id, node] as const));
  const nextChanges = changes.map((change) => {
    if (change.type !== "replace") {
      return change;
    }

    const currentNode = nodeById.get(change.id);
    if (!currentNode) {
      return change;
    }

    return {
      ...change,
      item: {
        ...currentNode,
        ...change.item,
        data: {
          ...currentNode.data,
          ...(change.item.data ?? {}),
        },
      },
    };
  });

  return applyNodeChanges(nextChanges, currentNodes);
}

function mergeScanResultsIntoDocument(
  current: DiagramDocument,
  devices: ScanDevice[],
  options: { syncIpByMac: boolean },
) {
  const byIp = new Map(devices.map((device) => [device.ipAddress, device]));
  const byMac = new Map(
    devices
      .map((device) => [normalizeMacAddress(device.macAddress), device] as const)
      .filter((entry): entry is [string, ScanDevice] => Boolean(entry[0])),
  );

  return {
    ...current,
    nodes: current.nodes.map((node) => {
      if (node.type === "groupNode") {
        return node;
      }

      const nodeMac = normalizeMacAddress(node.data.macAddress);
      const matchByMac = nodeMac ? byMac.get(nodeMac) : undefined;
      const matchByIp = node.data.ipAddress ? byIp.get(node.data.ipAddress) : undefined;
      const match = matchByMac ?? matchByIp;

      if (!match) {
        if (!node.data.ipAddress && !nodeMac) {
          return node;
        }

        return {
          ...node,
          data: {
            ...node.data,
            runtime: {
              ...node.data.runtime,
              reachable: false,
              matchedBy: undefined,
              profileConfidence: undefined,
              services: undefined,
              openPorts: undefined,
            },
          },
        };
      }

      const shouldSyncIp = Boolean(matchByMac) && options.syncIpByMac;

      return {
        ...node,
        data: {
          ...node.data,
          brand: node.data.brand ?? match.vendorHint,
          macAddress: node.data.macAddress ?? match.macAddress,
          ipAddress: shouldSyncIp ? match.ipAddress : node.data.ipAddress ?? match.ipAddress,
          runtime: {
            source: match.discoverySources.join(", "),
            lastSeen: match.lastSeen,
            reachable: match.reachable,
            matchedBy: matchByMac ? ("mac" as const) : ("ip" as const),
            profileConfidence: match.profileConfidence,
            services: match.serviceHints,
            openPorts: match.openPorts,
          },
        },
      };
    }),
  };
}

function AppShell() {
  const { t, formatDateTime } = useI18n();
  const {
    diagram,
    mutate,
    replace,
    pushSnapshot,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useUndoableDocument(createBlankDocument());
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>();
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string>();
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("library");
  const [scanOptions, setScanOptions] = useState<ScanOptions>({
    cidr: "192.168.1.0/24",
    timeoutMs: 700,
    includeMdns: true,
    maxHosts: 256,
  });
  const [scanDevices, setScanDevices] = useState<ScanDevice[]>([]);
  const [interfaces, setInterfaces] = useState<Awaited<ReturnType<typeof fetchInterfaces>>>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string>();
  const [draftSessionId, setDraftSessionId] = useState<string>(() => createId());
  const [isSaving, setIsSaving] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [flash, setFlash] = useState<FlashMessage | null>(null);
  const [apiToken, setApiToken] = useState(() => getStoredApiToken());
  const [searchFilters, setSearchFilters] = useState<SearchFilters>(defaultSearchFilters);
  const [monitorSettings, setMonitorSettings] = useState<MonitorSettings>(defaultMonitorSettings);
  const [localVersions, setLocalVersions] = useState<LocalVersionSnapshot[]>([]);
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string>();

  const flowWrapperRef = useRef<HTMLDivElement>(null);
  const flowInstanceRef = useRef<ReactFlowInstance<DiagramNode, DiagramEdge> | null>(null);
  const dragSnapshotRef = useRef<DiagramDocument | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const restoredWorkspaceRef = useRef(false);
  const loadedDraftKeysRef = useRef(new Set<string>());
  const skipDraftRestoreForWorkspaceRef = useRef<string>();
  const scanningRef = useRef(false);
  const lastPersistedSignatureRef = useRef<string>();
  const lastVersionSignatureRef = useRef<string>();
  const lastVersionCreatedAtRef = useRef<number>(0);

  const selectedNodeIdSet = useMemo(() => new Set(selectedNodeIds), [selectedNodeIds]);
  const selectedNodes = useMemo(
    () => diagram.nodes.filter((node) => selectedNodeIdSet.has(node.id)),
    [diagram.nodes, selectedNodeIdSet],
  );
  const selectedNode = useMemo(
    () => diagram.nodes.find((node) => node.id === selectedNodeId),
    [diagram.nodes, selectedNodeId],
  );
  const selectedEdge = useMemo(
    () => diagram.edges.find((edge) => edge.id === selectedEdgeId),
    [diagram.edges, selectedEdgeId],
  );
  const catalogEntries = useMemo(
    () => getDeviceCatalog(diagram.customDeviceProfiles),
    [diagram.customDeviceProfiles],
  );
  const knownMacAddresses = useMemo(
    () =>
      diagram.nodes
        .map((node) => normalizeMacAddress(node.data.macAddress))
        .filter((value): value is string => Boolean(value)),
    [diagram.nodes],
  );

  const workspaceKey = useMemo(
    () => buildWorkspaceKey(currentProjectId, draftSessionId),
    [currentProjectId, draftSessionId],
  );
  const workspaceLabel = useMemo(
    () =>
      currentProjectId
        ? t("sidebar.projects.workspaceCurrent", { name: diagram.metadata.name })
        : t("sidebar.projects.workspaceDraft", { name: diagram.metadata.name }),
    [currentProjectId, diagram.metadata.name, t],
  );
  const diagramSignature = useMemo(() => JSON.stringify(diagram), [diagram]);

  const matchingNodes = useMemo(
    () => diagram.nodes.filter((node) => matchesNodeFilters(node, searchFilters, catalogEntries)),
    [catalogEntries, diagram.nodes, searchFilters],
  );
  const matchingNodeIds = useMemo(() => new Set(matchingNodes.map((node) => node.id)), [matchingNodes]);
  const filtersActive = useMemo(() => hasActiveFilters(searchFilters), [searchFilters]);
  const summary = useMemo(
    () => summarizeDiagram(diagram.nodes, matchingNodeIds, catalogEntries),
    [catalogEntries, diagram.nodes, matchingNodeIds],
  );

  const canvasDocument = useMemo(() => {
    if (!filtersActive) {
      return {
        ...diagram,
        edges: diagram.edges.map((edge) => decorateEdge(edge)),
      };
    }

    return {
      ...diagram,
      nodes: diagram.nodes.map((node) => ({
        ...node,
        hidden: !matchingNodeIds.has(node.id),
        selected: matchingNodeIds.has(node.id) ? node.selected : false,
      })),
      edges: diagram.edges.map((edge) => decorateEdge({
        ...edge,
        hidden: !(matchingNodeIds.has(edge.source) && matchingNodeIds.has(edge.target)),
      })),
    };
  }, [diagram, filtersActive, matchingNodeIds]);

  const visibleNodeCount = filtersActive ? matchingNodeIds.size : diagram.nodes.length;
  const visibleEdgeCount = useMemo(() => {
    if (!filtersActive) {
      return diagram.edges.length;
    }

    return diagram.edges.filter(
      (edge) => matchingNodeIds.has(edge.source) && matchingNodeIds.has(edge.target),
    ).length;
  }, [diagram.edges, filtersActive, matchingNodeIds]);
  const toolbarSavedLabel = useMemo(
    () => formatSavedLabel(diagram.metadata.lastSavedAt, lastAutoSavedAt, formatDateTime, t),
    [diagram.metadata.lastSavedAt, formatDateTime, lastAutoSavedAt, t],
  );

  useEffect(() => {
    window.document.documentElement.dataset.theme = diagram.metadata.theme;
  }, [diagram.metadata.theme]);

  useEffect(() => {
    if (!flash) {
      return;
    }

    const timer = window.setTimeout(() => setFlash(null), 3500);
    return () => window.clearTimeout(timer);
  }, [flash]);

  useEffect(() => {
    const restoredWorkspace = loadLastWorkspace();
    if (!restoredWorkspace) {
      return;
    }

    const restoredDocument = normalizeDiagramDocument(restoredWorkspace.document);
    restoredWorkspaceRef.current = true;
    setCurrentProjectId(restoredWorkspace.currentProjectId);
    setDraftSessionId(restoredWorkspace.draftSessionId);
    setLastAutoSavedAt(restoredWorkspace.savedAt);
    lastPersistedSignatureRef.current = JSON.stringify(restoredDocument);
    replace(structuredClone(restoredDocument), false);
    setSelectedNodeId(undefined);
    setSelectedNodeIds([]);
    setSelectedEdgeId(undefined);
  }, [replace]);

  const setMessage = useCallback((tone: FlashMessage["tone"], text: string) => {
    setFlash({ tone, text });
  }, []);

  const refreshProjects = useCallback(async (options?: { silent?: boolean }) => {
    try {
      const items = await fetchProjects();
      const normalizedItems = items.map((project) => ({
        ...project,
        document: normalizeDiagramDocument(project.document),
      }));
      setProjects(normalizedItems);

      if (!currentProjectId && normalizedItems[0] && !restoredWorkspaceRef.current) {
        skipDraftRestoreForWorkspaceRef.current = buildWorkspaceKey(
          normalizedItems[0].id,
          draftSessionId,
        );
        setCurrentProjectId(normalizedItems[0].id);
        replace(structuredClone(normalizedItems[0].document), false);
      }
    } catch (error) {
      if (!options?.silent) {
        setMessage("error", error instanceof Error ? error.message : t("app.listProjectsError"));
      }
    }
  }, [currentProjectId, draftSessionId, replace, setMessage, t]);

  useEffect(() => {
    refreshProjects();
    fetchInterfaces()
      .then((items) => {
        setInterfaces(items);
        const preferredInterface = items.find((item) => item.isRecommended) ?? items[0];
        if (preferredInterface) {
          setScanOptions((current) => ({
            ...current,
            cidr: current.cidr === "192.168.1.0/24" ? preferredInterface.cidr : current.cidr,
          }));
        }
      })
      .catch(() => {
        setMessage("warning", t("app.interfacesDetectError"));
      });
  }, [refreshProjects, setMessage, t]);

  useEffect(() => {
    if (sidebarTab !== "projects") {
      return;
    }

    void refreshProjects({ silent: true });

    const refreshSilently = () => {
      void refreshProjects({ silent: true });
    };

    const timer = window.setInterval(refreshSilently, 12000);
    const handleFocus = () => refreshSilently();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshSilently();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [refreshProjects, sidebarTab]);

  useEffect(() => {
    const availableNodeIds = new Set(
      diagram.nodes
        .filter((node) => !filtersActive || matchingNodeIds.has(node.id))
        .map((node) => node.id),
    );
    const nextSelectedNodeIds = selectedNodeIds.filter((nodeId) => availableNodeIds.has(nodeId));

    if (nextSelectedNodeIds.length !== selectedNodeIds.length) {
      setSelectedNodeIds(nextSelectedNodeIds);
      setSelectedNodeId(nextSelectedNodeIds.length === 1 ? nextSelectedNodeIds[0] : undefined);
    }
  }, [diagram.nodes, filtersActive, matchingNodeIds, selectedNodeIds]);

  useEffect(() => {
    if (selectedNodeId && !diagram.nodes.some((node) => node.id === selectedNodeId)) {
      setSelectedNodeId(undefined);
    }
  }, [diagram.nodes, selectedNodeId]);

  useEffect(() => {
    if (selectedEdgeId && !diagram.edges.some((edge) => edge.id === selectedEdgeId)) {
      setSelectedEdgeId(undefined);
    }
  }, [diagram.edges, selectedEdgeId]);

  useEffect(() => {
    if (selectedNodeId && filtersActive && !matchingNodeIds.has(selectedNodeId)) {
      setSelectedNodeId(undefined);
    }
  }, [filtersActive, matchingNodeIds, selectedNodeId]);

  useEffect(() => {
    if (
      selectedEdgeId &&
      filtersActive &&
      !diagram.edges.some(
        (edge) =>
          edge.id === selectedEdgeId &&
          matchingNodeIds.has(edge.source) &&
          matchingNodeIds.has(edge.target),
      )
    ) {
      setSelectedEdgeId(undefined);
    }
  }, [diagram.edges, filtersActive, matchingNodeIds, selectedEdgeId]);

  useEffect(() => {
    const draftRecord = loadDraftRecord(workspaceKey);
    const versions = loadVersionSnapshots(workspaceKey).map((version) => ({
      ...version,
      document: normalizeDiagramDocument(version.document),
    }));

    setLocalVersions(versions);
    setLastAutoSavedAt(draftRecord?.savedAt);

    if (versions[0]) {
      lastVersionSignatureRef.current = JSON.stringify(versions[0].document);
      lastVersionCreatedAtRef.current = Date.parse(versions[0].savedAt) || 0;
    } else {
      lastVersionSignatureRef.current = undefined;
      lastVersionCreatedAtRef.current = 0;
    }

    if (loadedDraftKeysRef.current.has(workspaceKey)) {
      return;
    }

    if (skipDraftRestoreForWorkspaceRef.current === workspaceKey) {
      loadedDraftKeysRef.current.add(workspaceKey);
      skipDraftRestoreForWorkspaceRef.current = undefined;
      return;
    }

    loadedDraftKeysRef.current.add(workspaceKey);
    if (!draftRecord) {
      return;
    }

    const restoredDraftDocument = normalizeDiagramDocument(draftRecord.document);
    lastPersistedSignatureRef.current = JSON.stringify(restoredDraftDocument);
    replace(structuredClone(restoredDraftDocument), false);
    setSelectedNodeId(undefined);
    setSelectedNodeIds([]);
    setSelectedEdgeId(undefined);
  }, [workspaceKey, replace]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (lastPersistedSignatureRef.current === diagramSignature) {
        return;
      }

      const savedAt = new Date().toISOString();
      const draftSaved = saveDraftRecord({
        workspaceKey,
        currentProjectId,
        draftSessionId,
        projectName: diagram.metadata.name,
        savedAt,
        document: structuredClone(diagram),
      });
      if (!draftSaved) {
        return;
      }

      lastPersistedSignatureRef.current = diagramSignature;
      setLastAutoSavedAt(savedAt);

      const shouldCreateVersion =
        hasMeaningfulDiagramContent(diagram) &&
        diagramSignature !== lastVersionSignatureRef.current &&
        Date.now() - lastVersionCreatedAtRef.current > 60000;

      if (!shouldCreateVersion) {
        return;
      }

      const nextVersions = saveVersionSnapshot(workspaceKey, {
        id: createId(),
        savedAt,
        label: createVersionLabel(diagram.metadata.name, savedAt, formatDateTime, t),
        document: structuredClone(diagram),
      });
      lastVersionSignatureRef.current = diagramSignature;
      lastVersionCreatedAtRef.current = Date.now();
      setLocalVersions(nextVersions);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [
    currentProjectId,
    diagram,
    diagram.metadata.name,
    diagramSignature,
    draftSessionId,
    formatDateTime,
    t,
    workspaceKey,
  ]);

  const handleNodesChange = useCallback(
    (changes: NodeChange<DiagramNode>[]) => {
      const hasRemoval = changes.some((change) => change.type === "remove");
      mutate(
        (current) => ({
          ...current,
          nodes: applyNodeChangesSafely(changes, current.nodes),
        }),
        hasRemoval,
      );
    },
    [mutate],
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange<DiagramEdge>[]) => {
      const hasRemoval = changes.some((change) => change.type === "remove");
      mutate(
        (current) => ({
          ...current,
          edges: applyEdgeChanges(changes, current.edges),
        }),
        hasRemoval,
      );
    },
    [mutate],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      mutate(
        (current) => {
          const nextEdge = decorateEdge({
            ...connection,
            id: createId(),
            type: "smoothstep",
            label: t("app.linkLabel"),
            data: createDefaultEdgeData(),
            style: { stroke: "#53d1b6", strokeWidth: 2 },
          } as DiagramEdge);

          return {
            ...current,
            edges: addEdge<DiagramEdge>(nextEdge, current.edges),
          };
        },
        true,
      );
    },
    [mutate, t],
  );

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const payload = event.dataTransfer.getData("application/netcanvas-node");
      if (!payload || !flowInstanceRef.current) {
        return;
      }

      const parsed = JSON.parse(payload) as
        | { kind: "catalog"; deviceType: string }
        | { kind: "scan"; device: ScanDevice };
      const position = flowInstanceRef.current.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      if (parsed.kind === "catalog") {
        const entry = findCatalogEntry(parsed.deviceType, diagram.customDeviceProfiles);
        const nextNode = {
          ...buildNodeFromCatalog(entry, position),
          selected: true,
        };
        mutate(
          (current) => ({
            ...current,
            nodes: [...current.nodes.map((node) => ({ ...node, selected: false })), nextNode],
          }),
          true,
        );
        setSelectedNodeId(nextNode.id);
        setSelectedNodeIds([nextNode.id]);
        setSelectedEdgeId(undefined);
        return;
      }

      const nextNode = {
        ...buildNodeFromScan(parsed.device, position, diagram.customDeviceProfiles),
        selected: true,
      };
      mutate(
        (current) => ({
          ...current,
          nodes: [...current.nodes.map((node) => ({ ...node, selected: false })), nextNode],
        }),
        true,
      );
      setSelectedNodeId(nextNode.id);
      setSelectedNodeIds([nextNode.id]);
      setSelectedEdgeId(undefined);
    },
    [diagram.customDeviceProfiles, mutate],
  );

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }, []);

  const handleSelectionChange = useCallback((params: OnSelectionChangeParams) => {
    const nextSelectedNodeIds = params.nodes.map((node) => node.id);
    setSelectedNodeIds(nextSelectedNodeIds);
    setSelectedNodeId(nextSelectedNodeIds.length === 1 ? nextSelectedNodeIds[0] : undefined);
    setSelectedEdgeId(
      nextSelectedNodeIds.length === 0 && params.edges.length === 1 ? params.edges[0]?.id : undefined,
    );
  }, []);

  const handleNodeDragStart = useCallback(() => {
    dragSnapshotRef.current = structuredClone(diagram);
  }, [diagram]);

  const handleNodeDragStop = useCallback(() => {
    if (dragSnapshotRef.current) {
      pushSnapshot(dragSnapshotRef.current);
      dragSnapshotRef.current = null;
    }
  }, [pushSnapshot]);

  const handleAutoLayout = useCallback(() => {
    const keepSelection = (nodeId: string, selectedIds: string[]) =>
      selectedIds.length > 0 ? selectedIds.includes(nodeId) : selectedNodeId === nodeId;

    mutate(
      (current) => {
        const layoutResult = autoLayout(
          current.nodes,
          current.edges,
          current.metadata.autoLayoutMode ?? "minimalCrossing",
        );

        return {
          ...current,
          nodes: layoutResult.nodes.map((node) => ({
            ...node,
            selected: keepSelection(node.id, selectedNodeIds),
          })),
          edges: layoutResult.edges,
        };
      },
      true,
    );
  }, [mutate, selectedNodeId, selectedNodeIds]);

  const handleAutoLayoutModeChange = useCallback(
    (mode: AutoLayoutMode) => {
      mutate(
        (current) => ({
          ...current,
          metadata: {
            ...current.metadata,
            autoLayoutMode: mode,
          },
        }),
        false,
      );
    },
    [mutate],
  );

  const handleApplyNode = useCallback(
    (nodeId: string, data: DiagramNodeData) => {
      mutate(
        (current) => ({
          ...current,
          nodes: current.nodes.map((node) => {
            if (node.id !== nodeId) {
              return node;
            }

            if (node.type === "groupNode") {
              return { ...node, data };
            }

            const nextHeight = calculateDeviceNodeHeight(data.inputPorts, data.outputPorts);
            return {
              ...node,
              data,
              height: nextHeight,
              measured: {
                ...(node.measured ?? {}),
                width: typeof node.width === "number" ? node.width : 300,
                height: nextHeight,
              },
            };
          }),
        }),
        true,
      );
      setMessage("success", t("app.deviceUpdated"));
    },
    [mutate, setMessage, t],
  );

  const handlePreviewNode = useCallback(
    (nodeId: string, data: DiagramNodeData) => {
      mutate(
        (current) => ({
          ...current,
          nodes: current.nodes.map((node) => {
            if (node.id !== nodeId) {
              return node;
            }

            if (node.type === "groupNode") {
              return { ...node, data };
            }

            const nextHeight = calculateDeviceNodeHeight(data.inputPorts, data.outputPorts);
            return {
              ...node,
              data,
              height: nextHeight,
              measured: {
                ...(node.measured ?? {}),
                width: typeof node.width === "number" ? node.width : 300,
                height: nextHeight,
              },
            };
          }),
        }),
        false,
      );
    },
    [mutate],
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      mutate(
        (current) => ({
          ...current,
          nodes: current.nodes.filter((node) => node.id !== nodeId),
          edges: current.edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
        }),
        true,
      );
      setSelectedNodeId(undefined);
      setSelectedNodeIds([]);
    },
    [mutate],
  );

  const handleApplyBulkNodes = useCallback(
    (nodeIds: string[], draft: BulkNodeUpdateDraft) => {
      if (nodeIds.length === 0) {
        return;
      }

      const nodeIdSet = new Set(nodeIds);
      mutate(
        (current) => ({
          ...current,
          nodes: current.nodes.map((node) => {
            if (!nodeIdSet.has(node.id)) {
              return node;
            }

            let data = { ...node.data };

            if (draft.deviceType) {
              const entry = findCatalogEntry(draft.deviceType, diagram.customDeviceProfiles);
              const defaults = getDefaultBrandAndModel(entry);
              data = {
                ...data,
                deviceType: entry.key,
                brand: defaults.brand || data.brand,
                model: defaults.model || data.model,
                fillColor: draft.applyFillColor ? draft.fillColor : entry.fillColor,
                accentColor: draft.applyAccentColor ? draft.accentColor : entry.accentColor,
                icon: { kind: "preset" as const, value: entry.icon },
                inputPorts: entry.nodeType === "groupNode" ? 0 : entry.inputPorts ?? data.inputPorts ?? 1,
                outputPorts: entry.nodeType === "groupNode" ? 0 : entry.outputPorts ?? data.outputPorts ?? 1,
                connectsViaWifi: entry.key === "wifi" ? false : data.connectsViaWifi ?? false,
                actsAsAccessPoint: entry.key === "wifi" ? true : data.actsAsAccessPoint ?? false,
              };
            }

            if (draft.status) {
              data.status = draft.status;
            }

            if (draft.applyLocation) {
              data.location = draft.location;
            }

            if (draft.applyGroupTag) {
              data.groupTag = draft.groupTag;
            }

            if (draft.applyFillColor) {
              data.fillColor = draft.fillColor;
            }

            if (draft.applyAccentColor) {
              data.accentColor = draft.accentColor;
            }

            if (draft.showLabelMode === "show") {
              data.showLabel = true;
            }

            if (draft.showLabelMode === "hide") {
              data.showLabel = false;
            }

            return { ...node, data };
          }),
        }),
        true,
      );
      setMessage("success", t("app.bulkUpdated", { count: nodeIds.length }));
    },
    [diagram.customDeviceProfiles, mutate, setMessage, t],
  );

  const handleDeleteBulkNodes = useCallback(
    (nodeIds: string[]) => {
      if (nodeIds.length === 0) {
        return;
      }

      const nodeIdSet = new Set(nodeIds);
      mutate(
        (current) => ({
          ...current,
          nodes: current.nodes.filter((node) => !nodeIdSet.has(node.id)),
          edges: current.edges.filter(
            (edge) => !nodeIdSet.has(edge.source) && !nodeIdSet.has(edge.target),
          ),
        }),
        true,
      );
      setSelectedNodeId(undefined);
      setSelectedNodeIds([]);
      setMessage("success", t("app.bulkRemoved", { count: nodeIds.length }));
    },
    [mutate, setMessage, t],
  );

  const handlePreviewEdge = useCallback(
    (edgeId: string, data: DiagramEdgeData) => {
      mutate(
        (current) => ({
          ...current,
          edges: current.edges.map((edge) =>
            edge.id === edgeId ? decorateEdge({ ...edge, data }) : edge,
          ),
        }),
        false,
      );
    },
    [mutate],
  );

  const handleApplyEdge = useCallback(
    (edgeId: string, data: DiagramEdgeData) => {
      mutate(
        (current) => ({
          ...current,
          edges: current.edges.map((edge) =>
            edge.id === edgeId ? decorateEdge({ ...edge, data }) : edge,
          ),
        }),
        true,
      );
      setMessage("success", t("app.linkUpdated"));
    },
    [mutate, setMessage, t],
  );

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      mutate(
        (current) => ({
          ...current,
          edges: current.edges.filter((edge) => edge.id !== edgeId),
        }),
        true,
      );
      setSelectedEdgeId(undefined);
    },
    [mutate],
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Delete" || event.defaultPrevented || isEditableTarget(event.target)) {
        return;
      }

      if (selectedEdgeId) {
        event.preventDefault();
        handleDeleteEdge(selectedEdgeId);
        return;
      }

      if (selectedNodeIds.length > 1) {
        event.preventDefault();
        handleDeleteBulkNodes(selectedNodeIds);
        return;
      }

      if (selectedNodeId) {
        event.preventDefault();
        handleDeleteNode(selectedNodeId);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    handleDeleteBulkNodes,
    handleDeleteEdge,
    handleDeleteNode,
    selectedEdgeId,
    selectedNodeId,
    selectedNodeIds,
  ]);

  const handleProjectNameChange = useCallback(
    (name: string) => {
      mutate(
        (current) => ({
          ...current,
          metadata: {
            ...current.metadata,
            name,
          },
        }),
        false,
      );
    },
    [mutate],
  );

  const handleSave = useCallback(async () => {
    const previousWorkspaceKey = workspaceKey;
    setIsSaving(true);

    try {
      const project = await saveProject({
        id: currentProjectId,
        name: diagram.metadata.name,
        description: diagram.metadata.description,
        document: diagram,
      });

      const nextWorkspaceKey = buildWorkspaceKey(project.id, draftSessionId);
      if (!currentProjectId) {
        migrateWorkspaceStorage(previousWorkspaceKey, nextWorkspaceKey);
      }

      const savedAt = new Date().toISOString();
      const draftSaved = saveDraftRecord({
        workspaceKey: nextWorkspaceKey,
        currentProjectId: project.id,
        draftSessionId,
        projectName: project.document.metadata.name,
        savedAt,
        document: structuredClone(project.document),
      });
      const nextVersions = saveVersionSnapshot(nextWorkspaceKey, {
        id: createId(),
        savedAt,
        label: createVersionLabel(project.document.metadata.name, savedAt, formatDateTime, t, "manual"),
        document: structuredClone(project.document),
      });

      lastPersistedSignatureRef.current = draftSaved ? JSON.stringify(project.document) : undefined;
      lastVersionSignatureRef.current = JSON.stringify(project.document);
      lastVersionCreatedAtRef.current = Date.now();
      setCurrentProjectId(project.id);
      setLocalVersions(nextVersions);
      setLastAutoSavedAt(draftSaved ? savedAt : undefined);
      replace(structuredClone(normalizeDiagramDocument(project.document)), false);
      await refreshProjects();
      setMessage("success", t("app.saveSuccess"));
    } catch (error) {
      setMessage("error", error instanceof Error ? error.message : t("app.saveError"));
    } finally {
      setIsSaving(false);
    }
  }, [
    currentProjectId,
    diagram,
    draftSessionId,
    refreshProjects,
    replace,
    setMessage,
    formatDateTime,
    t,
    workspaceKey,
  ]);

  const resetWorkspaceTracking = useCallback(() => {
    setDraftSessionId(createId());
    setLocalVersions([]);
    setLastAutoSavedAt(undefined);
    lastPersistedSignatureRef.current = undefined;
    lastVersionSignatureRef.current = undefined;
    lastVersionCreatedAtRef.current = 0;
  }, []);

  const handleCreateNew = useCallback(() => {
    setCurrentProjectId(undefined);
    setSelectedNodeId(undefined);
    setSelectedNodeIds([]);
    setSelectedEdgeId(undefined);
    setSearchFilters(defaultSearchFilters);
    resetWorkspaceTracking();
    replace(createBlankDocument(), false);
    setMessage("info", t("app.newProjectCreated"));
  }, [replace, resetWorkspaceTracking, setMessage, t]);

  const handleOpenProject = useCallback(
    (project: SavedProject) => {
      const normalizedDocument = normalizeDiagramDocument(project.document);
      const projectWorkspaceKey = buildWorkspaceKey(project.id, draftSessionId);
      const localDraft = loadDraftRecord(projectWorkspaceKey);
      const serverTimestamp = parseTimestamp(project.updatedAt);
      const localTimestamp = parseTimestamp(localDraft?.savedAt);
      const serverIsNewerThanLocal =
        serverTimestamp !== undefined &&
        localTimestamp !== undefined &&
        serverTimestamp > localTimestamp;

      skipDraftRestoreForWorkspaceRef.current = projectWorkspaceKey;
      setCurrentProjectId(project.id);
      setSelectedNodeId(undefined);
      setSelectedNodeIds([]);
      setSelectedEdgeId(undefined);
      setSearchFilters(defaultSearchFilters);
      replace(structuredClone(normalizedDocument), false);

      if (serverIsNewerThanLocal && localDraft?.savedAt) {
        setMessage(
          "warning",
          t("app.projectLoadedServerNewer", {
            name: project.name,
            serverDate: formatDateTime(project.updatedAt),
            localDate: formatDateTime(localDraft.savedAt),
          }),
        );
        return;
      }

      setMessage("info", t("app.projectLoaded", { name: project.name }));
    },
    [draftSessionId, formatDateTime, replace, setMessage, t],
  );

  const handleDeleteProject = useCallback(
    async (project: SavedProject) => {
      try {
        await deleteProject(project.id);
        if (currentProjectId === project.id) {
          setCurrentProjectId(undefined);
          setSelectedNodeId(undefined);
          setSelectedNodeIds([]);
          setSelectedEdgeId(undefined);
          setSearchFilters(defaultSearchFilters);
          resetWorkspaceTracking();
          replace(createBlankDocument(), false);
        }
        await refreshProjects();
        setMessage("success", t("app.projectRemoved", { name: project.name }));
      } catch (error) {
        setMessage("error", error instanceof Error ? error.message : t("app.deleteError"));
      }
    },
    [currentProjectId, refreshProjects, replace, resetWorkspaceTracking, setMessage, t],
  );

  const handleCopyProjectViewLink = useCallback(
    async (project: SavedProject) => {
      try {
        const url = new URL(getProjectViewPath(project.id), window.location.origin).toString();
        await copyTextToClipboard(url);
        setMessage("success", t("app.viewLinkCopied", { name: project.name }));
      } catch (error) {
        setMessage("error", error instanceof Error ? error.message : t("app.viewLinkCopyError"));
      }
    },
    [setMessage, t],
  );

  const handleToggleTheme = useCallback(() => {
    mutate(
      (current) => ({
        ...current,
        metadata: {
          ...current.metadata,
          theme: current.metadata.theme === "dark" ? "light" : "dark",
        },
      }),
      true,
    );
  }, [mutate]);

  const handleToggleGrid = useCallback(() => {
    mutate(
      (current) => ({
        ...current,
        metadata: {
          ...current.metadata,
          showGrid: !current.metadata.showGrid,
        },
      }),
      true,
    );
  }, [mutate]);

  const handleToggleSnap = useCallback(() => {
    mutate(
      (current) => ({
        ...current,
        metadata: {
          ...current.metadata,
          snapToGrid: !current.metadata.snapToGrid,
        },
      }),
      true,
    );
  }, [mutate]);

  const handleExport = useCallback(
    async (kind: "png" | "svg" | "pdf" | "json") => {
      const shell = flowWrapperRef.current?.querySelector(".react-flow__viewport") as HTMLElement | null;
      const filenameBase = diagram.metadata.name.toLowerCase().replace(/\s+/g, "-") || "netcanvas";

      if (kind === "json") {
        exportToJson(diagram, `${filenameBase}.json`);
        return;
      }

      if (!shell) {
        setMessage("warning", t("app.exportNotReady"));
        return;
      }

      if (kind === "png") await exportToPng(shell, `${filenameBase}.png`);
      if (kind === "svg") await exportToSvg(shell, `${filenameBase}.svg`);
      if (kind === "pdf") await exportToPdf(shell, `${filenameBase}.pdf`);
      setMessage("success", t("app.exportDone", { kind: kind.toUpperCase() }));
    },
    [diagram, setMessage, t],
  );

  const handleImport = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) {
        return;
      }

      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as { document?: DiagramDocument } | DiagramDocument;
        const imported =
          "document" in parsed ? sanitizeImportedDocument(parsed.document) : sanitizeImportedDocument(parsed);

        setCurrentProjectId(undefined);
        setSelectedNodeId(undefined);
        setSelectedNodeIds([]);
        setSelectedEdgeId(undefined);
        setSearchFilters(defaultSearchFilters);
        resetWorkspaceTracking();
        replace(imported, true);
        setMessage("success", t("app.importSuccess"));
      } catch (error) {
        setMessage("error", error instanceof Error ? error.message : t("app.importError"));
      } finally {
        event.target.value = "";
      }
    },
    [replace, resetWorkspaceTracking, setMessage, t],
  );

  const executeScan = useCallback(
    async (options?: { silent?: boolean }) => {
      if (scanningRef.current) {
        return;
      }

      scanningRef.current = true;
      setIsScanning(true);

      try {
        const devices = await runScan(scanOptions);
        setScanDevices(devices);
        mutate(
          (current) =>
            mergeScanResultsIntoDocument(current, devices, {
              syncIpByMac: monitorSettings.syncIpByMac,
            }),
          false,
        );
        setMonitorSettings((current) => ({
          ...current,
          lastRunAt: new Date().toISOString(),
        }));

        if (!options?.silent) {
          setSidebarTab("scanner");
          setMessage("success", t("app.scanSuccess", { count: devices.length }));
        }
      } catch (error) {
        if (!options?.silent) {
          setMessage("error", error instanceof Error ? error.message : t("app.scanError"));
        }
      } finally {
        scanningRef.current = false;
        setIsScanning(false);
      }
    },
    [monitorSettings.syncIpByMac, mutate, scanOptions, setMessage, t],
  );

  useEffect(() => {
    if (!monitorSettings.enabled) {
      return;
    }

    void executeScan({ silent: true });
    const timer = window.setInterval(() => {
      void executeScan({ silent: true });
    }, monitorSettings.intervalSec * 1000);

    return () => window.clearInterval(timer);
  }, [executeScan, monitorSettings.enabled, monitorSettings.intervalSec]);

  const handleRunScan = useCallback(async () => {
    await executeScan();
  }, [executeScan]);

  const handleApiTokenChange = useCallback((token: string) => {
    setApiToken(token);
    setStoredApiToken(token);
  }, []);

  const handleCustomIconUpload = useCallback(
    (files: FileList | null) => {
      if (!files?.length) {
        return;
      }

      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          mutate(
            (current) => ({
              ...current,
              customIcons: [
                ...current.customIcons,
                {
                  id: createId(),
                  name: file.name,
                  mimeType: file.type || "image/png",
                  dataUrl: String(reader.result),
                },
              ],
            }),
            true,
          );
        };
        reader.readAsDataURL(file);
      });
    },
    [mutate],
  );

  const handleUpsertDeviceProfile = useCallback(
    (profile: DeviceProfile) => {
      const normalized = normalizeDeviceProfile(profile);
      mutate(
        (current) => {
          const nextProfiles = [
            ...current.customDeviceProfiles.filter((item) => item.key !== normalized.key),
            normalized,
          ].sort((left, right) => left.label.localeCompare(right.label));

          return {
            ...current,
            customDeviceProfiles: nextProfiles,
          };
        },
        true,
      );
      setMessage("success", t("app.catalogSaved", { name: normalized.label }));
    },
    [mutate, setMessage, t],
  );

  const handleDeleteDeviceProfile = useCallback(
    (key: string) => {
      const isBaseProfile = baseDeviceCatalog.some((item) => item.key === key);
      mutate(
        (current) => ({
          ...current,
          customDeviceProfiles: current.customDeviceProfiles.filter((item) => item.key !== key),
        }),
        true,
      );
      setMessage(
        "info",
        isBaseProfile ? t("app.catalogReset", { key }) : t("app.catalogRemoved", { key }),
      );
    },
    [mutate, setMessage, t],
  );

  const handleViewportChange = useCallback(
    (viewport: DiagramDocument["viewport"]) => {
      const unchanged =
        Math.abs(diagram.viewport.x - viewport.x) < 0.01 &&
        Math.abs(diagram.viewport.y - viewport.y) < 0.01 &&
        Math.abs(diagram.viewport.zoom - viewport.zoom) < 0.001;

      if (unchanged) {
        return;
      }

      mutate(
        (current) => ({
          ...current,
          viewport,
        }),
        false,
      );
    },
    [diagram.viewport, mutate],
  );

  const handleFocusNode = useCallback(
    async (nodeId: string) => {
      const node = diagram.nodes.find((item) => item.id === nodeId);
      if (!node || !flowInstanceRef.current) {
        return;
      }

      setSelectedNodeId(nodeId);
      setSelectedNodeIds([nodeId]);
      setSelectedEdgeId(undefined);
      const centerX = node.position.x + ((node.width as number | undefined) ?? 220) / 2;
      const centerY = node.position.y + ((node.height as number | undefined) ?? 72) / 2;
      await flowInstanceRef.current.setCenter(centerX, centerY, {
        zoom: Math.max(diagram.viewport.zoom, 1),
        duration: 380,
      });
    },
    [diagram.nodes, diagram.viewport.zoom],
  );

  const handleRestoreLocalVersion = useCallback(
    (versionId: string) => {
      const version = localVersions.find((item) => item.id === versionId);
      if (!version) {
        return;
      }

      replace(structuredClone(normalizeDiagramDocument(version.document)), true);
      setSelectedNodeId(undefined);
      setSelectedNodeIds([]);
      setSelectedEdgeId(undefined);
      setMessage("success", t("app.restoreSuccess", { label: version.label }));
    },
    [localVersions, replace, setMessage, t],
  );

  const handleExportInventory = useCallback(
    (kind: "csv" | "pdf") => {
      const filenameBase =
        `${diagram.metadata.name.toLowerCase().replace(/\s+/g, "-") || "netcanvas"}-inventario`;
      const options = {
        title: t("inventory.title"),
        formatDateTime,
        t,
        catalogEntries,
      };

      if (kind === "csv") {
        exportInventoryCsv(matchingNodes, `${filenameBase}.csv`, options);
      } else {
        exportInventoryPdf(matchingNodes, `${filenameBase}.pdf`, options);
      }

      setMessage("success", t("app.inventoryExportDone", { kind: kind.toUpperCase() }));
    },
    [catalogEntries, diagram.metadata.name, formatDateTime, matchingNodes, setMessage, t],
  );

  return (
    <div className="app-shell">
      <Toolbar
        projectName={diagram.metadata.name}
        theme={diagram.metadata.theme}
        version={APP_VERSION}
        lastSavedLabel={toolbarSavedLabel}
        showGrid={diagram.metadata.showGrid}
        snapToGrid={diagram.metadata.snapToGrid}
        showLegend={diagram.metadata.showLegend ?? true}
        autoLayoutMode={diagram.metadata.autoLayoutMode ?? "minimalCrossing"}
        canUndo={canUndo}
        canRedo={canRedo}
        busy={isSaving}
        onProjectNameChange={handleProjectNameChange}
        onSave={handleSave}
        onNew={handleCreateNew}
        onUndo={undo}
        onRedo={redo}
        onAutoLayout={handleAutoLayout}
        onAutoLayoutModeChange={handleAutoLayoutModeChange}
        onExport={handleExport}
        onImport={() => importRef.current?.click()}
        onToggleTheme={handleToggleTheme}
        onToggleGrid={handleToggleGrid}
        onToggleSnap={handleToggleSnap}
        onToggleLegend={() => {
          mutate(
            (current) => ({
              ...current,
              metadata: {
                ...current.metadata,
                showLegend: current.metadata.showLegend === false,
              },
            }),
            true,
          );
        }}
      />

      <main className="workspace">
        <Sidebar
          activeTab={sidebarTab}
          deviceCatalog={catalogEntries}
          customIcons={diagram.customIcons}
          projects={projects}
          currentProjectId={currentProjectId}
          scanOptions={scanOptions}
          scanDevices={scanDevices}
          interfaces={interfaces}
          isScanning={isScanning}
          apiToken={apiToken}
          searchFilters={searchFilters}
          summary={summary}
          filteredNodes={matchingNodes}
          monitorSettings={monitorSettings}
          workspaceLabel={workspaceLabel}
          localVersions={localVersions}
          lastAutoSavedAt={lastAutoSavedAt}
          knownMacAddresses={knownMacAddresses}
          onTabChange={setSidebarTab}
          onScanOptionsChange={setScanOptions}
          onScan={handleRunScan}
          onOpenProject={handleOpenProject}
          onDeleteProject={handleDeleteProject}
          onCopyProjectViewLink={handleCopyProjectViewLink}
          onApiTokenChange={handleApiTokenChange}
          onCustomIconUpload={handleCustomIconUpload}
          onSearchFiltersChange={setSearchFilters}
          onClearSearchFilters={() => setSearchFilters(defaultSearchFilters)}
          onFocusNode={handleFocusNode}
          onExportInventory={handleExportInventory}
          onMonitorSettingsChange={setMonitorSettings}
          onRestoreLocalVersion={handleRestoreLocalVersion}
          onUpsertDeviceProfile={handleUpsertDeviceProfile}
          onDeleteDeviceProfile={handleDeleteDeviceProfile}
        />

        <section className="workspace__canvas">
          <DiagramCanvas
            document={canvasDocument}
            flowRef={flowWrapperRef}
            visibleNodeCount={visibleNodeCount}
            visibleEdgeCount={visibleEdgeCount}
            onInit={(instance) => {
              flowInstanceRef.current = instance;
            }}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={handleConnect}
            onSelectionChange={handleSelectionChange}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onViewportChange={handleViewportChange}
            onNodeDragStart={handleNodeDragStart}
            onNodeDragStop={handleNodeDragStop}
          />
        </section>

        {selectedEdge ? (
          <ConnectionPropertiesPanel
            selectedEdge={selectedEdge}
            allNodes={diagram.nodes}
            onPreview={handlePreviewEdge}
            onApply={handleApplyEdge}
            onDelete={handleDeleteEdge}
          />
        ) : selectedNodes.length > 1 ? (
          <BulkPropertiesPanel
            deviceCatalog={catalogEntries}
            selectedNodes={selectedNodes}
            onApply={handleApplyBulkNodes}
            onDelete={handleDeleteBulkNodes}
          />
        ) : (
          <PropertiesPanel
            selectedNode={selectedNode}
            deviceCatalog={catalogEntries}
            allNodes={diagram.nodes}
            customIcons={diagram.customIcons}
            onPreview={handlePreviewNode}
            onApply={handleApplyNode}
            onDelete={handleDeleteNode}
          />
        )}
      </main>

      <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={handleImport} />
      {flash && <div className={`toast is-${flash.tone}`}>{flash.text}</div>}
    </div>
  );
}

export default function App() {
  const readonlyProjectId = resolveReadonlyProjectId();

  return (
    <ReactFlowProvider>
      {readonlyProjectId ? <ReadonlyProjectView projectId={readonlyProjectId} /> : <AppShell />}
    </ReactFlowProvider>
  );
}
