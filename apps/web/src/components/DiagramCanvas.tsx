import { memo, useMemo, type CSSProperties } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  NodeResizer,
  Panel,
  Position,
  ReactFlow,
} from "@xyflow/react";
import type {
  Connection,
  EdgeChange,
  NodeChange,
  NodeProps,
  OnSelectionChangeParams,
  ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useI18n } from "../i18n/provider";
import { findCatalogEntry } from "../lib/deviceCatalog";
import { iconRegistry } from "../lib/iconRegistry";
import type { DiagramDocument, DiagramEdge, DiagramNode, DiagramNodeData } from "../types";

function DeviceIcon({ data }: { data: DiagramNodeData }) {
  if (data.icon.kind === "custom") {
    return <img src={data.icon.dataUrl} alt={data.label} className="node-card__custom-icon" />;
  }

  const Icon = iconRegistry[data.icon.value] ?? iconRegistry[data.deviceType] ?? iconRegistry.computer;
  return <Icon size={22} strokeWidth={2.1} />;
}

const DeviceNodeCard = memo(({ data, selected }: NodeProps<DiagramNode>) => {
  const { t } = useI18n();
  const runtimeState = data.runtime?.reachable;
  const status = runtimeState === undefined ? data.status : runtimeState ? "active" : "warning";
  const statusLabel =
    status === "active"
      ? t("common.active")
      : status === "inactive"
        ? t("common.inactive")
        : status === "warning"
          ? t("common.warning")
          : t("common.unknown");

  return (
    <div
      className={`node-card is-${status} ${selected ? "is-selected" : ""}`}
      style={
        {
          "--node-fill": data.fillColor,
          "--node-accent": data.accentColor,
        } as CSSProperties
      }
    >
      <Handle type="target" position={Position.Left} />
      <div className="node-card__icon">
        <DeviceIcon data={data} />
      </div>
      <div className="node-card__text">
        <strong>{data.label}</strong>
        {data.showLabel && <span>{data.ipAddress || data.model || findCatalogEntry(data.deviceType).label}</span>}
      </div>
      <div className="node-card__status">{statusLabel}</div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
});

const GroupNodeCard = memo(({ data, selected }: NodeProps<DiagramNode>) => {
  const { t } = useI18n();

  return (
    <div
      className={`group-card ${selected ? "is-selected" : ""}`}
      style={
        {
          "--node-fill": data.fillColor,
          "--node-accent": data.accentColor,
        } as CSSProperties
      }
    >
      <NodeResizer minWidth={220} minHeight={160} lineStyle={{ borderColor: data.accentColor }} />
      <div className="group-card__header">
        <strong>{data.label}</strong>
        <span>{data.subnet || data.groupTag || t("canvas.segment")}</span>
      </div>
      <p>{data.notes || t("canvas.groupHint")}</p>
    </div>
  );
});

const nodeTypes = {
  deviceNode: DeviceNodeCard,
  groupNode: GroupNodeCard,
};

interface DiagramCanvasProps {
  document: DiagramDocument;
  flowRef: React.RefObject<HTMLDivElement>;
  visibleNodeCount: number;
  visibleEdgeCount: number;
  onInit(instance: ReactFlowInstance<DiagramNode, DiagramEdge>): void;
  onNodesChange(changes: NodeChange<DiagramNode>[]): void;
  onEdgesChange(changes: EdgeChange<DiagramEdge>[]): void;
  onConnect(connection: Connection): void;
  onSelectionChange(params: OnSelectionChangeParams): void;
  onDrop(event: React.DragEvent<HTMLDivElement>): void;
  onDragOver(event: React.DragEvent<HTMLDivElement>): void;
  onViewportChange(viewport: DiagramDocument["viewport"]): void;
  onNodeDragStart(): void;
  onNodeDragStop(): void;
}

export function DiagramCanvas({
  document,
  flowRef,
  visibleNodeCount,
  visibleEdgeCount,
  onInit,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onSelectionChange,
  onDrop,
  onDragOver,
  onViewportChange,
  onNodeDragStart,
  onNodeDragStop,
}: DiagramCanvasProps) {
  const { t } = useI18n();
  const minimapNodeColor = useMemo(
    () => (node: DiagramNode) => node.data.accentColor || "#53d1b6",
    [],
  );

  return (
    <div className="canvas-shell" ref={flowRef} onDrop={onDrop} onDragOver={onDragOver}>
      <ReactFlow
        nodes={document.nodes}
        edges={document.edges}
        nodeTypes={nodeTypes}
        viewport={document.viewport}
        onInit={onInit}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onSelectionChange={onSelectionChange}
        onViewportChange={onViewportChange}
        onNodeDragStart={onNodeDragStart}
        onNodeDragStop={onNodeDragStop}
        minZoom={0.2}
        maxZoom={1.8}
        snapToGrid={document.metadata.snapToGrid}
        snapGrid={[24, 24]}
        colorMode={document.metadata.theme}
      >
        {document.metadata.showGrid && (
          <Background gap={24} size={1} variant={BackgroundVariant.Dots} />
        )}
        <MiniMap nodeColor={minimapNodeColor} pannable zoomable />
        <Controls />
        <Panel position="top-left" className="canvas-panel">
          <strong>{visibleNodeCount}</strong>
          <span>{t("canvas.devices")}</span>
          <strong>{visibleEdgeCount}</strong>
          <span>{t("canvas.links")}</span>
        </Panel>
      </ReactFlow>
    </div>
  );
}
