import { FileSpreadsheet, FileText, LocateFixed } from "lucide-react";
import { useI18n } from "../i18n/provider";
import { findCatalogEntry, locationSuggestions, type DeviceCatalogEntry } from "../lib/deviceCatalog";
import { hasActiveFilters } from "../lib/diagramAnalytics";
import type { DiagramNode, DiagramSummary, SearchFilters } from "../types";

interface InsightsPanelProps {
  deviceCatalog: DeviceCatalogEntry[];
  filters: SearchFilters;
  summary: DiagramSummary;
  results: DiagramNode[];
  onFiltersChange(next: SearchFilters): void;
  onClearFilters(): void;
  onFocusNode(nodeId: string): void;
  onExportInventory(kind: "csv" | "pdf"): void;
}

function getNodeStatus(node: DiagramNode, t: (key: string) => string) {
  if (node.data.runtime?.reachable === true) {
    return t("common.active");
  }

  if (node.data.runtime?.reachable === false) {
    return t("insights.noResponse");
  }

  if (node.data.status === "inactive") {
    return t("common.inactive");
  }

  if (node.data.status === "warning") {
    return t("common.warning");
  }

  return t("common.unknown");
}

export function InsightsPanel({
  deviceCatalog,
  filters,
  summary,
  results,
  onFiltersChange,
  onClearFilters,
  onFocusNode,
  onExportInventory,
}: InsightsPanelProps) {
  const { t } = useI18n();
  const filtersActive = hasActiveFilters(filters);
  const inventoryNodes = results.filter((node) => node.type !== "groupNode");

  return (
    <section className="sidebar__panel">
      <div className="sidebar__panel-head">
        <h2>{t("insights.title")}</h2>
        <p>{t("insights.subtitle")}</p>
      </div>

      <label className="field">
        <span>{t("insights.search")}</span>
        <input
          placeholder={t("insights.searchPlaceholder")}
          value={filters.query}
          onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })}
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span>{t("insights.type")}</span>
          <select
            className="field-control field-control--select"
            value={filters.deviceType}
            onChange={(event) => onFiltersChange({ ...filters, deviceType: event.target.value })}
          >
            <option value="">{t("common.all")}</option>
            {deviceCatalog.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t("insights.status")}</span>
          <select
            className="field-control field-control--select"
            value={filters.status}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                status: event.target.value as SearchFilters["status"],
              })
            }
          >
            <option value="all">{t("common.all")}</option>
            <option value="active">{t("common.active")}</option>
            <option value="inactive">{t("common.inactive")}</option>
            <option value="warning">{t("common.warning")}</option>
            <option value="unknown">{t("common.unknown")}</option>
          </select>
        </label>
      </div>

      <div className="field-row">
        <label className="field">
          <span>{t("insights.location")}</span>
          <input
            list="insights-locations"
            value={filters.location}
            onChange={(event) => onFiltersChange({ ...filters, location: event.target.value })}
          />
          <datalist id="insights-locations">
            {locationSuggestions.map((location) => (
              <option key={location} value={location} />
            ))}
          </datalist>
        </label>

        <label className="field">
          <span>{t("insights.brand")}</span>
          <input
            placeholder={t("insights.brandPlaceholder")}
            value={filters.brand}
            onChange={(event) => onFiltersChange({ ...filters, brand: event.target.value })}
          />
        </label>
      </div>

      {filtersActive && (
        <button type="button" className="primary" onClick={onClearFilters}>
          {t("insights.clearFilters")}
        </button>
      )}

      <div className="sidebar__section">
        <div className="sidebar__section-head">
          <h3>{t("insights.summary")}</h3>
          <span>{t("insights.items", { count: summary.totalNodes })}</span>
        </div>

        <div className="insights-stats">
          <div className="summary-card insight-stat">
            <strong>{summary.activeNodes}</strong>
            <span>{t("insights.active")}</span>
          </div>
          <div className="summary-card insight-stat">
            <strong>{summary.warningNodes}</strong>
            <span>{t("insights.warnings")}</span>
          </div>
          <div className="summary-card insight-stat">
            <strong>{summary.withIpAddress}</strong>
            <span>{t("insights.withIp")}</span>
          </div>
          <div className="summary-card insight-stat">
            <strong>{summary.withoutLocation}</strong>
            <span>{t("insights.withoutLocation")}</span>
          </div>
        </div>

        <div className="summary-card">
          <strong>{t("insights.byType")}</strong>
          <div className="insights-tags">
            {summary.byType.map((item) => (
              <span key={item.key} className="insights-tag">
                {item.label}: {item.count}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="sidebar__section">
        <div className="sidebar__section-head">
          <h3>{t("insights.inventory")}</h3>
          <span>{t("insights.items", { count: inventoryNodes.length })}</span>
        </div>

        <div className="summary-card">
          <strong>{t("insights.inventory")}</strong>
          <p>{t("insights.inventorySubtitle", { count: inventoryNodes.length })}</p>
          <div className="inventory-actions">
            <button
              type="button"
              className="primary button-with-icon"
              onClick={() => onExportInventory("csv")}
              disabled={inventoryNodes.length === 0}
            >
              <FileSpreadsheet size={16} strokeWidth={2.1} />
              <span>{t("insights.exportCsv")}</span>
            </button>
            <button
              type="button"
              className="primary button-with-icon"
              onClick={() => onExportInventory("pdf")}
              disabled={inventoryNodes.length === 0}
            >
              <FileText size={16} strokeWidth={2.1} />
              <span>{t("insights.exportPdf")}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="sidebar__section">
        <div className="sidebar__section-head">
          <h3>{t("insights.results")}</h3>
          <span>{results.length}</span>
        </div>

        <div className="asset-list">
          {results.length === 0 && (
            <p className="empty-state">{t("insights.noResults")}</p>
          )}

          {results.map((node) => (
            <div key={node.id} className="project-card result-card">
              <div>
                <strong>{node.data.label}</strong>
                <span>{findCatalogEntry(node.data.deviceType, deviceCatalog).label}</span>
                <small>
                  {node.data.ipAddress || t("common.noIp")} - {node.data.location || t("common.noLocation")} -{" "}
                  {getNodeStatus(node, t)}
                </small>
              </div>
              <div className="project-card__actions">
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => onFocusNode(node.id)}
                  title={t("insights.focusCanvas")}
                  aria-label={t("insights.focusNode", { name: node.data.label })}
                >
                  <LocateFixed size={16} strokeWidth={2.1} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
