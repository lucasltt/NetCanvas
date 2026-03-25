import type { OnSelectionChangeParams, Viewport } from "@xyflow/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchProjectView } from "../api/client";
import { useI18n } from "../i18n/provider";
import { normalizeDiagramDocument } from "../lib/deviceCatalog";
import { decorateEdge } from "../lib/edgePresentation";
import type { SavedProject } from "../types";
import { DiagramCanvas } from "./DiagramCanvas";
import { ReadonlyInspectorPanel } from "./ReadonlyInspectorPanel";

interface ReadonlyProjectViewProps {
  projectId: string;
}

const defaultViewport: Viewport = { x: 0, y: 0, zoom: 1 };
const noop = () => {};

export function ReadonlyProjectView({ projectId }: ReadonlyProjectViewProps) {
  const { t, formatDateTime } = useI18n();
  const [project, setProject] = useState<SavedProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [viewport, setViewport] = useState<Viewport>(defaultViewport);
  const [selectedNodeId, setSelectedNodeId] = useState<string>();
  const [selectedEdgeId, setSelectedEdgeId] = useState<string>();
  const flowWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadProject() {
      setLoading(true);
      setErrorMessage(undefined);

      try {
        const nextProject = await fetchProjectView(projectId);
        const normalizedDocument = normalizeDiagramDocument(nextProject.document);
        if (!cancelled) {
          setProject({
            ...nextProject,
            document: normalizedDocument,
          });
          setViewport(normalizedDocument.viewport);
          setSelectedNodeId(undefined);
          setSelectedEdgeId(undefined);
        }
      } catch (error) {
        if (!cancelled) {
          setProject(null);
          setErrorMessage(error instanceof Error ? error.message : t("viewer.loadError"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProject();
    return () => {
      cancelled = true;
    };
  }, [projectId, t]);

  useEffect(() => {
    if (!project) {
      return;
    }

    window.document.documentElement.dataset.theme = project.document.metadata.theme;
  }, [project]);

  const document = useMemo(() => {
    if (!project) {
      return undefined;
    }

    return {
      ...project.document,
      viewport,
      nodes: project.document.nodes.map((node) => ({
        ...node,
        selected: node.id === selectedNodeId,
      })),
      edges: project.document.edges.map((edge) =>
        decorateEdge({
          ...edge,
          selected: edge.id === selectedEdgeId,
        }),
      ),
    };
  }, [project, selectedEdgeId, selectedNodeId, viewport]);

  const selectedNode = useMemo(
    () => document?.nodes.find((node) => node.id === selectedNodeId),
    [document, selectedNodeId],
  );
  const selectedEdge = useMemo(
    () => document?.edges.find((edge) => edge.id === selectedEdgeId),
    [document, selectedEdgeId],
  );

  function handleSelectionChange(params: OnSelectionChangeParams) {
    const nextNode = params.nodes[params.nodes.length - 1];
    const nextEdge = params.edges[params.edges.length - 1];

    if (nextNode) {
      setSelectedNodeId(nextNode.id);
      setSelectedEdgeId(undefined);
      return;
    }

    if (nextEdge) {
      setSelectedNodeId(undefined);
      setSelectedEdgeId(nextEdge.id);
      return;
    }

    setSelectedNodeId(undefined);
    setSelectedEdgeId(undefined);
  }

  return (
    <div className="viewer-shell">
      <div className="viewer-header">
        <span className="eyebrow">{t("viewer.mode")}</span>
        <h1>{project?.name || t("viewer.loadingTitle")}</h1>
        <p>
          {project?.description || t("viewer.subtitle")}
          {project?.updatedAt ? ` · ${t("viewer.lastUpdated", { date: formatDateTime(project.updatedAt) })}` : ""}
        </p>
      </div>

      <section className="viewer-canvas">
        {loading && (
          <div className="viewer-state summary-card">
            <strong>{t("viewer.loadingTitle")}</strong>
            <p>{t("viewer.loadingDescription")}</p>
          </div>
        )}

        {!loading && errorMessage && (
          <div className="viewer-state summary-card summary-card--warning">
            <strong>{t("viewer.errorTitle")}</strong>
            <p>{errorMessage}</p>
          </div>
        )}

        {!loading && document && (
          <div className="viewer-layout">
            <div className="workspace__canvas viewer-canvas-panel">
              <DiagramCanvas
                document={document}
                flowRef={flowWrapperRef}
                visibleNodeCount={document.nodes.length}
                visibleEdgeCount={document.edges.length}
                readOnly
                onInit={noop}
                onNodesChange={noop}
                onEdgesChange={noop}
                onConnect={noop}
                onSelectionChange={handleSelectionChange}
                onDrop={noop}
                onDragOver={noop}
                onViewportChange={setViewport}
                onNodeDragStart={noop}
                onNodeDragStop={noop}
              />
            </div>

              <ReadonlyInspectorPanel
                selectedNode={selectedNode}
                selectedEdge={selectedEdge}
                allNodes={document.nodes}
                deviceCatalog={document.customDeviceProfiles}
              />
          </div>
        )}
      </section>
    </div>
  );
}
