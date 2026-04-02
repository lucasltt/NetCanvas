import { memo, useEffect, useMemo, type CSSProperties } from "react";
import { Wifi } from "lucide-react";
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
  useUpdateNodeInternals,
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
import { getEffectiveStatus } from "../lib/diagramAnalytics";
import { findCatalogEntry } from "../lib/deviceCatalog";
import { iconRegistry } from "../lib/iconRegistry";
import type { DiagramDocument, DiagramEdge, DiagramNode, DiagramNodeData, LinkType } from "../types";

const linkTypeColors: Record<LinkType, string> = {
  ethernet: "#53d1b6",
  fiber: "#60a5fa",
  wifi: "#f4b740",
  vpn: "#fb923c",
  serial: "#a78bfa",
  power: "#f87171",
};

function DeviceIcon({ data }: { data: DiagramNodeData }) {
  if (data.icon.kind === "custom") {
    return <img src={data.icon.dataUrl} alt={data.label} className="node-card__custom-icon" />;
  }

  const Icon = iconRegistry[data.icon.value] ?? iconRegistry[data.deviceType] ?? iconRegistry.computer;
  return <Icon size={22} strokeWidth={2.1} />;
}

function buildHandleOffsets(count: number) {
  if (count <= 0) {
    return [];
  }

  if (count <= 1) {
    return [50];
  }

  const padding = count <= 2 ? 24 : count <= 4 ? 20 : count <= 8 ? 16 : count <= 16 ? 12 : 9;
  const usable = Math.max(0, 100 - padding * 2);
  const step = usable / Math.max(1, count - 1);
  return Array.from({ length: count }, (_, index) => padding + step * index);
}

const DeviceNodeCard = memo(({ id, data, selected }: NodeProps<DiagramNode>) => {
  const { t } = useI18n();
  const updateNodeInternals = useUpdateNodeInternals();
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
  const showsWirelessClient = Boolean(data.connectsViaWifi || data.wifiLinked);
  const showsWirelessAp = Boolean(data.actsAsAccessPoint);
  const wirelessIndicator = showsWirelessAp ? "ap" : showsWirelessClient ? "client" : undefined;

  useEffect(() => {
    const timer = window.requestAnimationFrame(() => {
      updateNodeInternals(id);
    });

    return () => window.cancelAnimationFrame(timer);
  }, [
    data.actsAsAccessPoint,
    data.connectsViaWifi,
    data.inputPorts,
    data.label,
    data.outputPorts,
    data.showLabel,
    data.wifiLinked,
    id,
    updateNodeInternals,
  ]);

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
      {(() => {
        const inputCount = Math.max(0, Math.min(64, Math.round(data.inputPorts ?? 1)));
        const isCompact = inputCount > 12;
        return buildHandleOffsets(inputCount).map((offset, index) => (
          <Handle
            key={`in-${index + 1}`}
            id={`in-${index + 1}`}
            type="target"
            position={Position.Left}
            className={`node-card__handle ${isCompact ? "is-compact" : ""}`}
            style={{ top: `${offset}%` }}
          />
        ));
      })()}
      <div className="node-card__icon">
        <DeviceIcon data={data} />
      </div>
      <div className="node-card__text">
        <strong>{data.label}</strong>
        {data.showLabel && (
          <span>{data.ipAddress || data.model || data.deviceTypeLabel || findCatalogEntry(data.deviceType).label}</span>
        )}
      </div>
      <div className="node-card__signals">
        <div
          className={`node-card__status is-${status}`}
          title={statusLabel}
          aria-label={statusLabel}
          role="img"
        >
          <span className="node-card__status-dot" />
        </div>
        {wirelessIndicator && (
          <div
            className={`node-card__wireless ${wirelessIndicator === "ap" ? "is-ap" : ""}`}
            title={wirelessIndicator === "ap" ? t("canvas.wifiAccessPoint") : t("canvas.wifiLinked")}
            aria-label={wirelessIndicator === "ap" ? t("canvas.wifiAccessPoint") : t("canvas.wifiLinked")}
          >
            <Wifi size={12} strokeWidth={2.1} />
          </div>
        )}
      </div>
      {(() => {
        const outputCount = Math.max(0, Math.min(64, Math.round(data.outputPorts ?? 1)));
        const isCompact = outputCount > 12;
        return buildHandleOffsets(outputCount).map((offset, index) => (
          <Handle
            key={`out-${index + 1}`}
            id={`out-${index + 1}`}
            type="source"
            position={Position.Right}
            className={`node-card__handle ${isCompact ? "is-compact" : ""}`}
            style={{ top: `${offset}%` }}
          />
        ));
      })()}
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
      <NodeResizer
        isVisible={Boolean(selected)}
        minWidth={220}
        minHeight={160}
        lineStyle={{ borderColor: data.accentColor }}
      />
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
  readOnly?: boolean;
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
  readOnly = false,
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
  const nodes = useMemo<DiagramNode[]>(() => {
    const wifiLinkedNodeIds = new Set<string>();
    document.edges.forEach((edge) => {
      if ((edge.data?.linkType ?? "ethernet") === "wifi") {
        wifiLinkedNodeIds.add(edge.source);
        wifiLinkedNodeIds.add(edge.target);
      }
    });

    return document.nodes.map((node) => ({
      ...node,
      zIndex: node.type === "groupNode" ? 0 : node.selected ? 20 : 10,
      data: {
        ...node.data,
        wifiLinked: wifiLinkedNodeIds.has(node.id) || Boolean(node.data.connectsViaWifi),
        deviceTypeLabel: findCatalogEntry(node.data.deviceType, document.customDeviceProfiles).label,
      },
    }));
  }, [document.customDeviceProfiles, document.edges, document.nodes]);
  const minimapNodeColor = useMemo(
    () => (node: DiagramNode) => node.data.accentColor || "#53d1b6",
    [],
  );
  const minimapNodeStrokeColor = useMemo(
    () => (node: DiagramNode) => node.data.fillColor || "#0f1d2d",
    [],
  );
  const visibleNodes = useMemo(
    () => nodes.filter((node) => !node.hidden),
    [nodes],
  );
  const visibleEdges = useMemo(
    () => document.edges.filter((edge) => !edge.hidden),
    [document.edges],
  );
  const legendNodeTypes = useMemo(
    () =>
      [...visibleNodes.reduce((accumulator, node) => {
        const key = node.data.deviceType;
        accumulator.set(key, (accumulator.get(key) ?? 0) + 1);
        return accumulator;
      }, new Map<string, number>()).entries()]
        .map(([key, count]) => ({
          key,
          count,
          label: findCatalogEntry(key, document.customDeviceProfiles).label,
          iconKey: findCatalogEntry(key, document.customDeviceProfiles).icon,
        }))
        .sort((left, right) => right.count - left.count)
        .slice(0, 6),
    [document.customDeviceProfiles, visibleNodes],
  );
  const legendStatuses = useMemo(
    () =>
      [...visibleNodes.reduce((accumulator, node) => {
        const key = getEffectiveStatus(node);
        accumulator.set(key, (accumulator.get(key) ?? 0) + 1);
        return accumulator;
      }, new Map<string, number>()).entries()],
    [visibleNodes],
  );
  const legendLinks = useMemo(
    () =>
      [...visibleEdges.reduce((accumulator, edge) => {
        const key = (edge.data?.linkType ?? "ethernet") as LinkType;
        accumulator.set(key, (accumulator.get(key) ?? 0) + 1);
        return accumulator;
      }, new Map<LinkType, number>()).entries()],
    [visibleEdges],
  );

  return (
    <div
      className={`canvas-shell ${readOnly ? "is-readonly" : ""}`}
      ref={flowRef}
      onDrop={readOnly ? undefined : onDrop}
      onDragOver={readOnly ? undefined : onDragOver}
    >
      <ReactFlow
        nodes={nodes}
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
        elementsSelectable
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
        nodesFocusable
        edgesFocusable
        elevateNodesOnSelect={false}
        panOnDrag={readOnly ? true : undefined}
      >
        {document.metadata.showGrid && (
          <Background gap={24} size={1} variant={BackgroundVariant.Dots} />
        )}
        <MiniMap
          nodeColor={minimapNodeColor}
          nodeStrokeColor={minimapNodeStrokeColor}
          nodeStrokeWidth={2}
          nodeBorderRadius={10}
          bgColor={document.metadata.theme === "dark" ? "#0f1d2d" : "#f4f8fc"}
          maskColor={document.metadata.theme === "dark" ? "rgba(8, 18, 30, 0.38)" : "rgba(19, 37, 60, 0.12)"}
          pannable
          zoomable
        />
        <Controls />
        <Panel position="top-left" className="canvas-panel">
          <strong>{visibleNodeCount}</strong>
          <span>{t("canvas.devices")}</span>
          <strong>{visibleEdgeCount}</strong>
          <span>{t("canvas.links")}</span>
        </Panel>
        {document.metadata.showLegend !== false && (legendNodeTypes.length > 0 || legendLinks.length > 0) && (
          <Panel position="top-right" className="canvas-legend">
            <strong>{t("canvas.legendTitle")}</strong>

            {legendNodeTypes.length > 0 && (
              <div className="canvas-legend__section">
                <span className="canvas-legend__label">{t("canvas.legendTypes")}</span>
                <div className="canvas-legend__items">
                  {legendNodeTypes.map((item) => {
                    const Icon = iconRegistry[item.iconKey] ?? iconRegistry[item.key] ?? iconRegistry.computer;
                    return (
                      <span key={item.key} className="canvas-legend__chip">
                        <Icon size={13} strokeWidth={2.1} />
                        <span>
                          {item.label} · {item.count}
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {legendStatuses.length > 0 && (
              <div className="canvas-legend__section">
                <span className="canvas-legend__label">{t("canvas.legendStatuses")}</span>
                <div className="canvas-legend__items">
                  {legendStatuses.map(([status, count]) => (
                    <span key={status} className="canvas-legend__chip">
                      <span className={`canvas-legend__dot is-${status}`} />
                      <span>
                        {status === "active"
                          ? t("common.active")
                          : status === "inactive"
                            ? t("common.inactive")
                            : status === "warning"
                              ? t("common.warning")
                              : t("common.unknown")}{" "}
                        · {count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {legendLinks.length > 0 && (
              <div className="canvas-legend__section">
                <span className="canvas-legend__label">{t("canvas.legendLinks")}</span>
                <div className="canvas-legend__items">
                  {legendLinks.map(([type, count]) => (
                    <span key={type} className="canvas-legend__chip">
                      <span
                        className={`canvas-legend__link-sample ${type === "wifi" || type === "vpn" ? "is-dashed" : ""}`}
                        style={{ "--legend-color": linkTypeColors[type] } as CSSProperties}
                      />
                      <span>
                        {t(`connection.linkTypes.${type}`)} · {count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
}
