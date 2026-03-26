import { useMemo } from "react";
import { useI18n } from "../i18n/provider";
import { findCatalogEntry, type DeviceCatalogEntry } from "../lib/deviceCatalog";
import type { DiagramEdge, DiagramNode } from "../types";

interface ReadonlyInspectorPanelProps {
  selectedNode?: DiagramNode;
  selectedEdge?: DiagramEdge;
  allNodes: DiagramNode[];
  deviceCatalog: DeviceCatalogEntry[];
}

function statusLabel(
  node: DiagramNode,
  translate: (key: string, params?: Record<string, string | number>) => string,
) {
  const reachable = node.data.runtime?.reachable;
  if (reachable === true) {
    return translate("common.active");
  }
  if (reachable === false) {
    return translate("insights.noResponse");
  }
  if (node.data.status === "inactive") {
    return translate("common.inactive");
  }
  if (node.data.status === "warning") {
    return translate("common.warning");
  }
  return translate("common.unknown");
}

function renderValue(value?: string | number | null) {
  if (value === undefined || value === null || value === "") {
    return "-";
  }

  return String(value);
}

function renderToggle(value: boolean | undefined, translate: (key: string) => string) {
  return value ? translate("common.active") : translate("common.inactive");
}

export function ReadonlyInspectorPanel({
  selectedNode,
  selectedEdge,
  allNodes,
  deviceCatalog,
}: ReadonlyInspectorPanelProps) {
  const { t, formatDateTime } = useI18n();

  const edgeEndpoints = useMemo(() => {
    if (!selectedEdge) {
      return undefined;
    }

    return {
      source: allNodes.find((node) => node.id === selectedEdge.source),
      target: allNodes.find((node) => node.id === selectedEdge.target),
    };
  }, [allNodes, selectedEdge]);

  if (!selectedNode && !selectedEdge) {
    return (
      <aside className="properties viewer-properties">
        <div className="properties__header">
          <h2>{t("viewer.inspectorTitle")}</h2>
          <p>{t("viewer.mode")}</p>
        </div>
        <div className="properties__scroll">
          <div className="summary-card">
            <strong>{t("viewer.selectHintTitle")}</strong>
            <p>{t("viewer.selectHintDescription")}</p>
          </div>
        </div>
      </aside>
    );
  }

  if (selectedEdge && edgeEndpoints) {
    const edgeData = selectedEdge.data;

    return (
      <aside className="properties viewer-properties">
        <div className="properties__header">
          <h2>{t("connection.title")}</h2>
          <p>{t("connection.edgeId", { id: selectedEdge.id })}</p>
        </div>
        <div className="properties__scroll">
          <div className="properties__sections">
            <div className="summary-card">
              <strong>{edgeData?.label || t("connection.linkDetails")}</strong>
              <p>
                {edgeEndpoints.source?.data.label || selectedEdge.source} →{" "}
                {edgeEndpoints.target?.data.label || selectedEdge.target}
              </p>
            </div>

            <details className="property-section" open>
              <summary>{t("connection.summary")}</summary>
              <div className="property-section__content">
                <label className="field field--readonly">
                  <span>{t("connection.from")}</span>
                  <div className="field__value">{edgeEndpoints.source?.data.label || selectedEdge.source}</div>
                </label>
                <label className="field field--readonly">
                  <span>{t("connection.to")}</span>
                  <div className="field__value">{edgeEndpoints.target?.data.label || selectedEdge.target}</div>
                </label>
              </div>
            </details>

            <details className="property-section" open>
              <summary>{t("connection.linkDetails")}</summary>
              <div className="property-section__content">
                <div className="field-row">
                  <label className="field field--readonly">
                    <span>{t("connection.linkType")}</span>
                    <div className="field__value">{t(`connection.linkTypes.${edgeData?.linkType ?? "ethernet"}`)}</div>
                  </label>
                  <label className="field field--readonly">
                    <span>{t("connection.mode")}</span>
                    <div className="field__value">
                      {edgeData?.mode ? t(`connection.modes.${edgeData.mode}`) : "-"}
                    </div>
                  </label>
                </div>

                <div className="field-row">
                  <label className="field field--readonly">
                    <span>{t("connection.fromPort")}</span>
                    <div className="field__value">{renderValue(edgeData?.sourcePort)}</div>
                  </label>
                  <label className="field field--readonly">
                    <span>{t("connection.toPort")}</span>
                    <div className="field__value">{renderValue(edgeData?.targetPort)}</div>
                  </label>
                </div>

                <div className="field-row">
                  <label className="field field--readonly">
                    <span>{t("connection.speed")}</span>
                    <div className="field__value">{renderValue(edgeData?.speed)}</div>
                  </label>
                  <label className="field field--readonly">
                    <span>{t("connection.cableType")}</span>
                    <div className="field__value">{renderValue(edgeData?.cableType)}</div>
                  </label>
                </div>
              </div>
            </details>

            {edgeData?.notes && (
              <details className="property-section" open>
                <summary>{t("connection.notesSection")}</summary>
                <div className="property-section__content">
                  <label className="field field--readonly">
                    <span>{t("connection.notes")}</span>
                    <div className="field__value">{edgeData.notes}</div>
                  </label>
                </div>
              </details>
            )}
          </div>
        </div>
      </aside>
    );
  }

  if (!selectedNode) {
    return null;
  }

  const isGroup = selectedNode.type === "groupNode";

  return (
    <aside className="properties viewer-properties">
      <div className="properties__header">
        <h2>{isGroup ? t("properties.group") : t("properties.device")}</h2>
        <p>{t("properties.nodeId", { id: selectedNode.id })}</p>
      </div>
      <div className="properties__scroll">
        <div className="properties__sections">
          <div className="summary-card">
            <strong>{selectedNode.data.label}</strong>
            <p>{findCatalogEntry(selectedNode.data.deviceType, deviceCatalog).label}</p>
          </div>

          <details className="property-section" open>
            <summary>{t("properties.identification")}</summary>
            <div className="property-section__content">
              <div className="field-row">
                <label className="field field--readonly">
                  <span>{t("properties.type")}</span>
                  <div className="field__value">{findCatalogEntry(selectedNode.data.deviceType, deviceCatalog).label}</div>
                </label>
                <label className="field field--readonly">
                  <span>{t("properties.location")}</span>
                  <div className="field__value">{renderValue(selectedNode.data.location)}</div>
                </label>
              </div>

              <div className="field-row">
                <label className="field field--readonly">
                  <span>{t("properties.brand")}</span>
                  <div className="field__value">{renderValue(selectedNode.data.brand)}</div>
                </label>
                <label className="field field--readonly">
                  <span>{t("properties.model")}</span>
                  <div className="field__value">{renderValue(selectedNode.data.model)}</div>
                </label>
              </div>
            </div>
          </details>

          <details className="property-section" open>
            <summary>{t("properties.networkStatus")}</summary>
            <div className="property-section__content">
              <div className="field-row">
                <label className="field field--readonly">
                  <span>{t("properties.ip")}</span>
                  <div className="field__value">{renderValue(selectedNode.data.ipAddress)}</div>
                </label>
                <label className="field field--readonly">
                  <span>{t("properties.mac")}</span>
                  <div className="field__value">{renderValue(selectedNode.data.macAddress)}</div>
                </label>
              </div>

              <div className="field-row">
                <label className="field field--readonly">
                  <span>{t("properties.status")}</span>
                  <div className="field__value">{statusLabel(selectedNode, t)}</div>
                </label>
                <label className="field field--readonly">
                  <span>{t("properties.groupTag")}</span>
                  <div className="field__value">{renderValue(selectedNode.data.groupTag)}</div>
                </label>
              </div>

              <label className="field field--readonly">
                <span>{t("properties.subnet")}</span>
                <div className="field__value">{renderValue(selectedNode.data.subnet)}</div>
              </label>

              {!isGroup && (
                <div className="field-row">
                  <label className="field field--readonly">
                    <span>{t("properties.connectsViaWifi")}</span>
                    <div className="field__value">
                      {renderToggle(selectedNode.data.connectsViaWifi, t)}
                    </div>
                  </label>
                  <label className="field field--readonly">
                    <span>{t("properties.actsAsAccessPoint")}</span>
                    <div className="field__value">
                      {renderToggle(selectedNode.data.actsAsAccessPoint, t)}
                    </div>
                  </label>
                </div>
              )}
            </div>
          </details>

          {selectedNode.data.runtime && (
            <details className="property-section" open>
              <summary>{t("viewer.runtimeTitle")}</summary>
              <div className="property-section__content">
                <div className="field-row">
                  <label className="field field--readonly">
                    <span>{t("viewer.discoverySource")}</span>
                    <div className="field__value">{renderValue(selectedNode.data.runtime.source)}</div>
                  </label>
                  <label className="field field--readonly">
                    <span>{t("viewer.lastSeen")}</span>
                    <div className="field__value">{formatDateTime(selectedNode.data.runtime.lastSeen)}</div>
                  </label>
                </div>
              </div>
            </details>
          )}

          {selectedNode.data.notes && (
            <details className="property-section" open>
              <summary>{t("properties.notesSection")}</summary>
              <div className="property-section__content">
                <label className="field field--readonly">
                  <span>{t("properties.notes")}</span>
                  <div className="field__value">{selectedNode.data.notes}</div>
                </label>
              </div>
            </details>
          )}
        </div>
      </div>
    </aside>
  );
}
