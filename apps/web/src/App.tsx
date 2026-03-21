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
import { exportToJson, exportToPdf, exportToPng, exportToSvg } from "./lib/exportDiagram";
import { autoLayout } from "./lib/layout";
import type {
  DiagramDocument,
  DiagramEdge,
  DiagramNode,
  DiagramNodeData,
  FlashMessage,
  SavedProject,
  ScanDevice,
  ScanOptions,
  SidebarTab,
} from "./types";
import "./styles.css";

interface UndoState {
  past: DiagramDocument[];
  present: DiagramDocument;
  future: DiagramDocument[];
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
  const [isSaving, setIsSaving] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [flash, setFlash] = useState<FlashMessage | null>(null);
  const [apiToken, setApiToken] = useState(() => getStoredApiToken());

  const flowWrapperRef = useRef<HTMLDivElement>(null);
  const flowInstanceRef = useRef<ReactFlowInstance<DiagramNode, DiagramEdge> | null>(null);
  const dragSnapshotRef = useRef<DiagramDocument | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const selectedNode = useMemo(
    () => diagram.nodes.find((node) => node.id === selectedNodeId),
    [diagram.nodes, selectedNodeId],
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

  const setMessage = useCallback((tone: FlashMessage["tone"], text: string) => {
    setFlash({ tone, text });
  }, []);

  const refreshProjects = useCallback(async () => {
    try {
      const items = await fetchProjects();
      setProjects(items);
      if (!currentProjectId && items[0]) {
        setCurrentProjectId(items[0].id);
        replace(structuredClone(items[0].document));
      }
    } catch (error) {
      setMessage("error", error instanceof Error ? error.message : "Não foi possível listar projetos.");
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
        setMessage("warning", "Interfaces locais não puderam ser detectadas automaticamente.");
      });
  }, [refreshProjects, setMessage]);

  useEffect(() => {
    if (selectedNodeId && !diagram.nodes.some((node) => node.id === selectedNodeId)) {
      setSelectedNodeId(undefined);
    }
  }, [diagram.nodes, selectedNodeId]);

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
    setIsSaving(true);
    try {
      const project = await saveProject({
        id: currentProjectId,
        name: diagram.metadata.name,
        description: diagram.metadata.description,
        document: diagram,
      });
      setCurrentProjectId(project.id);
      replace(structuredClone(project.document));
      await refreshProjects();
      setMessage("success", "Projeto salvo com sucesso.");
    } catch (error) {
      setMessage("error", error instanceof Error ? error.message : "Falha ao salvar projeto.");
    } finally {
      setIsSaving(false);
    }
  }, [currentProjectId, diagram, refreshProjects, replace, setMessage]);

  const handleCreateNew = useCallback(() => {
    setCurrentProjectId(undefined);
    setSelectedNodeId(undefined);
    replace(createBlankDocument(), false);
    setMessage("info", "Novo projeto criado localmente.");
  }, [replace, setMessage]);

  const handleOpenProject = useCallback(
    (project: SavedProject) => {
      setCurrentProjectId(project.id);
      setSelectedNodeId(undefined);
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
          replace(createBlankDocument(), false);
        }
        await refreshProjects();
        setMessage("success", `Projeto "${project.name}" removido.`);
      } catch (error) {
        setMessage("error", error instanceof Error ? error.message : "Não foi possível excluir.");
      }
    },
    [currentProjectId, refreshProjects, replace, setMessage],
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
        setMessage("warning", "O canvas ainda não está pronto para exportação.");
        return;
      }

      if (kind === "png") await exportToPng(shell, `${filenameBase}.png`);
      if (kind === "svg") await exportToSvg(shell, `${filenameBase}.svg`);
      if (kind === "pdf") await exportToPdf(shell, `${filenameBase}.pdf`);
      setMessage("success", `Exportação ${kind.toUpperCase()} concluída.`);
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
        replace(imported, true);
        setCurrentProjectId(undefined);
        setMessage("success", "Projeto importado em memória. Salve para persistir no backend.");
      } catch (error) {
        setMessage("error", error instanceof Error ? error.message : "Falha ao importar JSON.");
      } finally {
        event.target.value = "";
      }
    },
    [replace, setMessage],
  );

  const handleRunScan = useCallback(async () => {
    setIsScanning(true);
    try {
      const devices = await runScan(scanOptions);
      setScanDevices(devices);
      mutate(
        (current) => ({
          ...current,
          nodes: current.nodes.map((node) => {
            const match = devices.find((device) => device.ipAddress === node.data.ipAddress);
            if (!match) {
              return node;
            }
            return {
              ...node,
              data: {
                ...node.data,
                runtime: {
                  source: match.discoverySources.join(", "),
                  lastSeen: match.lastSeen,
                  reachable: match.reachable,
                },
              },
            };
          }),
        }),
        false,
      );
      setSidebarTab("scanner");
      setMessage("success", `${devices.length} dispositivos identificados na rede.`);
    } catch (error) {
      setMessage("error", error instanceof Error ? error.message : "Falha na varredura.");
    } finally {
      setIsScanning(false);
    }
  }, [mutate, scanOptions, setMessage]);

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

  return (
    <div className="app-shell">
      <Toolbar
        projectName={diagram.metadata.name}
        theme={diagram.metadata.theme}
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
          onTabChange={setSidebarTab}
          onScanOptionsChange={setScanOptions}
          onScan={handleRunScan}
          onOpenProject={handleOpenProject}
          onDeleteProject={handleDeleteProject}
          onApiTokenChange={handleApiTokenChange}
          onCustomIconUpload={handleCustomIconUpload}
        />

        <section className="workspace__canvas">
          <DiagramCanvas
            document={diagram}
            flowRef={flowWrapperRef}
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
