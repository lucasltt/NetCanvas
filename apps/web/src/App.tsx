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
import { DiagramCanvas } from "./components/DiagramCanvas";
import { PropertiesPanel } from "./components/PropertiesPanel";
import { Sidebar } from "./components/Sidebar";
import { Toolbar } from "./components/Toolbar";
import {
  buildNodeFromCatalog,
  buildNodeFromScan,
  createBlankDocument,
  findCatalogEntry,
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
  DiagramDocument,
  DiagramEdge,
  DiagramNode,
  DiagramNodeData,
  FlashMessage,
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

const APP_VERSION = "v0.1.0";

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
    document.metadata.name !== "Projeto sem titulo"
  );
}

function createVersionLabel(projectName: string, savedAt: string, kind: "auto" | "manual" = "auto") {
  const dateLabel = new Date(savedAt).toLocaleString("pt-BR");
  return `${kind === "manual" ? "Salvo" : "Auto-save"} - ${projectName} - ${dateLabel}`;
}

function formatSavedLabel(lastSavedAt?: string, lastAutoSavedAt?: string) {
  if (lastSavedAt) {
    return `Ultimo salvamento: ${new Date(lastSavedAt).toLocaleString("pt-BR")}`;
  }

  if (lastAutoSavedAt) {
    return `Rascunho local: ${new Date(lastAutoSavedAt).toLocaleString("pt-BR")}`;
  }

  return "Ainda sem salvamento";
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
          },
        },
      };
    }),
  };
}

function AppShell() {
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
  const [draftSessionId, setDraftSessionId] = useState<string>(() => crypto.randomUUID());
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
  const scanningRef = useRef(false);
  const lastPersistedSignatureRef = useRef<string>();
  const lastVersionSignatureRef = useRef<string>();
  const lastVersionCreatedAtRef = useRef<number>(0);

  const selectedNode = useMemo(
    () => diagram.nodes.find((node) => node.id === selectedNodeId),
    [diagram.nodes, selectedNodeId],
  );

  const workspaceKey = useMemo(
    () => buildWorkspaceKey(currentProjectId, draftSessionId),
    [currentProjectId, draftSessionId],
  );
  const workspaceLabel = useMemo(
    () => (currentProjectId ? `Projeto atual: ${diagram.metadata.name}` : `Rascunho local: ${diagram.metadata.name}`),
    [currentProjectId, diagram.metadata.name],
  );
  const diagramSignature = useMemo(() => JSON.stringify(diagram), [diagram]);

  const matchingNodes = useMemo(
    () => diagram.nodes.filter((node) => matchesNodeFilters(node, searchFilters)),
    [diagram.nodes, searchFilters],
  );
  const matchingNodeIds = useMemo(() => new Set(matchingNodes.map((node) => node.id)), [matchingNodes]);
  const filtersActive = useMemo(() => hasActiveFilters(searchFilters), [searchFilters]);
  const summary = useMemo(
    () => summarizeDiagram(diagram.nodes, matchingNodeIds),
    [diagram.nodes, matchingNodeIds],
  );

  const canvasDocument = useMemo(() => {
    if (!filtersActive) {
      return diagram;
    }

    return {
      ...diagram,
      nodes: diagram.nodes.map((node) => ({
        ...node,
        hidden: !matchingNodeIds.has(node.id),
        selected: matchingNodeIds.has(node.id) ? node.selected : false,
      })),
      edges: diagram.edges.map((edge) => ({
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
    () => formatSavedLabel(diagram.metadata.lastSavedAt, lastAutoSavedAt),
    [diagram.metadata.lastSavedAt, lastAutoSavedAt],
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

    restoredWorkspaceRef.current = true;
    setCurrentProjectId(restoredWorkspace.currentProjectId);
    setDraftSessionId(restoredWorkspace.draftSessionId);
    setLastAutoSavedAt(restoredWorkspace.savedAt);
    lastPersistedSignatureRef.current = JSON.stringify(restoredWorkspace.document);
    replace(structuredClone(restoredWorkspace.document), false);
  }, [replace]);

  const setMessage = useCallback((tone: FlashMessage["tone"], text: string) => {
    setFlash({ tone, text });
  }, []);

  const refreshProjects = useCallback(async () => {
    try {
      const items = await fetchProjects();
      setProjects(items);

      if (!currentProjectId && items[0] && !restoredWorkspaceRef.current) {
        setCurrentProjectId(items[0].id);
        replace(structuredClone(items[0].document), false);
      }
    } catch (error) {
      setMessage("error", error instanceof Error ? error.message : "Nao foi possivel listar projetos.");
    }
  }, [currentProjectId, replace, setMessage]);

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
        setMessage("warning", "Interfaces locais nao puderam ser detectadas automaticamente.");
      });
  }, [refreshProjects, setMessage]);

  useEffect(() => {
    if (selectedNodeId && !diagram.nodes.some((node) => node.id === selectedNodeId)) {
      setSelectedNodeId(undefined);
    }
  }, [diagram.nodes, selectedNodeId]);

  useEffect(() => {
    if (selectedNodeId && filtersActive && !matchingNodeIds.has(selectedNodeId)) {
      setSelectedNodeId(undefined);
    }
  }, [filtersActive, matchingNodeIds, selectedNodeId]);

  useEffect(() => {
    const draftRecord = loadDraftRecord(workspaceKey);
    const versions = loadVersionSnapshots(workspaceKey);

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

    loadedDraftKeysRef.current.add(workspaceKey);
    if (!draftRecord) {
      return;
    }

    lastPersistedSignatureRef.current = JSON.stringify(draftRecord.document);
    replace(structuredClone(draftRecord.document), false);
    setSelectedNodeId(undefined);
  }, [workspaceKey, replace]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (lastPersistedSignatureRef.current === diagramSignature) {
        return;
      }

      const savedAt = new Date().toISOString();
      saveDraftRecord({
        workspaceKey,
        currentProjectId,
        draftSessionId,
        projectName: diagram.metadata.name,
        savedAt,
        document: structuredClone(diagram),
      });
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
        id: crypto.randomUUID(),
        savedAt,
        label: createVersionLabel(diagram.metadata.name, savedAt),
        document: structuredClone(diagram),
      });
      lastVersionSignatureRef.current = diagramSignature;
      lastVersionCreatedAtRef.current = Date.now();
      setLocalVersions(nextVersions);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [currentProjectId, diagram, diagram.metadata.name, diagramSignature, draftSessionId, workspaceKey]);

  const handleNodesChange = useCallback(
    (changes: NodeChange<DiagramNode>[]) => {
      const hasRemoval = changes.some((change) => change.type === "remove");
      mutate(
        (current) => ({
          ...current,
          nodes: applyNodeChanges(changes, current.nodes),
        }),
        hasRemoval,
      );
    },
    [mutate],
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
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
        (current) => ({
          ...current,
          edges: addEdge(
            {
              ...connection,
              id: crypto.randomUUID(),
              type: "smoothstep",
              label: "Link",
              style: { stroke: "#53d1b6", strokeWidth: 2 },
            },
            current.edges,
          ),
        }),
        true,
      );
    },
    [mutate],
  );

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const payload = event.dataTransfer.getData("application/netchart-node");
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
        const entry = findCatalogEntry(parsed.deviceType);
        mutate(
          (current) => ({
            ...current,
            nodes: [...current.nodes, buildNodeFromCatalog(entry, position)],
          }),
          true,
        );
        return;
      }

      mutate(
        (current) => ({
          ...current,
          nodes: [...current.nodes, buildNodeFromScan(parsed.device, position)],
        }),
        true,
      );
    },
    [mutate],
  );

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }, []);

  const handleSelectionChange = useCallback((params: OnSelectionChangeParams) => {
    setSelectedNodeId(params.nodes[0]?.id);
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
    mutate(
      (current) => ({
        ...current,
        nodes: autoLayout(current.nodes, current.edges),
      }),
      true,
    );
  }, [mutate]);

  const handleApplyNode = useCallback(
    (nodeId: string, data: DiagramNodeData) => {
      mutate(
        (current) => ({
          ...current,
          nodes: current.nodes.map((node) => (node.id === nodeId ? { ...node, data } : node)),
        }),
        true,
      );
      setMessage("success", "Dispositivo atualizado.");
    },
    [mutate, setMessage],
  );

  const handlePreviewNode = useCallback(
    (nodeId: string, data: DiagramNodeData) => {
      mutate(
        (current) => ({
          ...current,
          nodes: current.nodes.map((node) => (node.id === nodeId ? { ...node, data } : node)),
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
    },
    [mutate],
  );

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
      saveDraftRecord({
        workspaceKey: nextWorkspaceKey,
        currentProjectId: project.id,
        draftSessionId,
        projectName: project.document.metadata.name,
        savedAt,
        document: structuredClone(project.document),
      });
      const nextVersions = saveVersionSnapshot(nextWorkspaceKey, {
        id: crypto.randomUUID(),
        savedAt,
        label: createVersionLabel(project.document.metadata.name, savedAt, "manual"),
        document: structuredClone(project.document),
      });

      lastPersistedSignatureRef.current = JSON.stringify(project.document);
      lastVersionSignatureRef.current = JSON.stringify(project.document);
      lastVersionCreatedAtRef.current = Date.now();
      setCurrentProjectId(project.id);
      setLocalVersions(nextVersions);
      setLastAutoSavedAt(savedAt);
      replace(structuredClone(project.document), false);
      await refreshProjects();
      setMessage("success", "Projeto salvo com sucesso.");
    } catch (error) {
      setMessage("error", error instanceof Error ? error.message : "Falha ao salvar projeto.");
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
    workspaceKey,
  ]);

  const resetWorkspaceTracking = useCallback(() => {
    setDraftSessionId(crypto.randomUUID());
    setLocalVersions([]);
    setLastAutoSavedAt(undefined);
    lastPersistedSignatureRef.current = undefined;
    lastVersionSignatureRef.current = undefined;
    lastVersionCreatedAtRef.current = 0;
  }, []);

  const handleCreateNew = useCallback(() => {
    setCurrentProjectId(undefined);
    setSelectedNodeId(undefined);
    setSearchFilters(defaultSearchFilters);
    resetWorkspaceTracking();
    replace(createBlankDocument(), false);
    setMessage("info", "Novo projeto criado localmente.");
  }, [replace, resetWorkspaceTracking, setMessage]);

  const handleOpenProject = useCallback(
    (project: SavedProject) => {
      setCurrentProjectId(project.id);
      setSelectedNodeId(undefined);
      setSearchFilters(defaultSearchFilters);
      replace(structuredClone(project.document), false);
      setMessage("info", `Projeto "${project.name}" carregado.`);
    },
    [replace, setMessage],
  );

  const handleDeleteProject = useCallback(
    async (project: SavedProject) => {
      try {
        await deleteProject(project.id);
        if (currentProjectId === project.id) {
          setCurrentProjectId(undefined);
          setSelectedNodeId(undefined);
          setSearchFilters(defaultSearchFilters);
          resetWorkspaceTracking();
          replace(createBlankDocument(), false);
        }
        await refreshProjects();
        setMessage("success", `Projeto "${project.name}" removido.`);
      } catch (error) {
        setMessage("error", error instanceof Error ? error.message : "Nao foi possivel excluir.");
      }
    },
    [currentProjectId, refreshProjects, replace, resetWorkspaceTracking, setMessage],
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
      const filenameBase = diagram.metadata.name.toLowerCase().replace(/\s+/g, "-") || "netchart";

      if (kind === "json") {
        exportToJson(diagram, `${filenameBase}.json`);
        return;
      }

      if (!shell) {
        setMessage("warning", "O canvas ainda nao esta pronto para exportacao.");
        return;
      }

      if (kind === "png") await exportToPng(shell, `${filenameBase}.png`);
      if (kind === "svg") await exportToSvg(shell, `${filenameBase}.svg`);
      if (kind === "pdf") await exportToPdf(shell, `${filenameBase}.pdf`);
      setMessage("success", `Exportacao ${kind.toUpperCase()} concluida.`);
    },
    [diagram, setMessage],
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
        setSearchFilters(defaultSearchFilters);
        resetWorkspaceTracking();
        replace(imported, true);
        setMessage("success", "Projeto importado em memoria. Salve para persistir no backend.");
      } catch (error) {
        setMessage("error", error instanceof Error ? error.message : "Falha ao importar JSON.");
      } finally {
        event.target.value = "";
      }
    },
    [replace, resetWorkspaceTracking, setMessage],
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
          setMessage("success", `${devices.length} dispositivos identificados na rede.`);
        }
      } catch (error) {
        if (!options?.silent) {
          setMessage("error", error instanceof Error ? error.message : "Falha na varredura.");
        }
      } finally {
        scanningRef.current = false;
        setIsScanning(false);
      }
    },
    [monitorSettings.syncIpByMac, mutate, scanOptions, setMessage],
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
                  id: crypto.randomUUID(),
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

      replace(structuredClone(version.document), true);
      setSelectedNodeId(undefined);
      setMessage("success", `Versao local restaurada: ${version.label}.`);
    },
    [localVersions, replace, setMessage],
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
        canUndo={canUndo}
        canRedo={canRedo}
        busy={isSaving}
        onProjectNameChange={handleProjectNameChange}
        onSave={handleSave}
        onNew={handleCreateNew}
        onUndo={undo}
        onRedo={redo}
        onAutoLayout={handleAutoLayout}
        onExport={handleExport}
        onImport={() => importRef.current?.click()}
        onToggleTheme={handleToggleTheme}
        onToggleGrid={handleToggleGrid}
        onToggleSnap={handleToggleSnap}
      />

      <main className="workspace">
        <Sidebar
          activeTab={sidebarTab}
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
          onTabChange={setSidebarTab}
          onScanOptionsChange={setScanOptions}
          onScan={handleRunScan}
          onOpenProject={handleOpenProject}
          onDeleteProject={handleDeleteProject}
          onApiTokenChange={handleApiTokenChange}
          onCustomIconUpload={handleCustomIconUpload}
          onSearchFiltersChange={setSearchFilters}
          onClearSearchFilters={() => setSearchFilters(defaultSearchFilters)}
          onFocusNode={handleFocusNode}
          onMonitorSettingsChange={setMonitorSettings}
          onRestoreLocalVersion={handleRestoreLocalVersion}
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

        <PropertiesPanel
          selectedNode={selectedNode}
          customIcons={diagram.customIcons}
          onPreview={handlePreviewNode}
          onApply={handleApplyNode}
          onDelete={handleDeleteNode}
        />
      </main>

      <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={handleImport} />
      {flash && <div className={`toast is-${flash.tone}`}>{flash.text}</div>}
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <AppShell />
    </ReactFlowProvider>
  );
}
