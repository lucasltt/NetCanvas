import { LocateFixed } from "lucide-react";
import { deviceCatalog, locationSuggestions } from "../lib/deviceCatalog";
import { hasActiveFilters } from "../lib/diagramAnalytics";
import { findCatalogEntry } from "../lib/deviceCatalog";
import type { DiagramNode, DiagramSummary, SearchFilters } from "../types";

interface InsightsPanelProps {
  filters: SearchFilters;
  summary: DiagramSummary;
  results: DiagramNode[];
  onFiltersChange(next: SearchFilters): void;
  onClearFilters(): void;
  onFocusNode(nodeId: string): void;
}

function getNodeStatus(node: DiagramNode) {
  if (node.data.runtime?.reachable === true) {
    return "Ativo";
  }

  if (node.data.runtime?.reachable === false) {
    return "Sem resposta";
  }

  if (node.data.status === "inactive") {
    return "Inativo";
  }

  if (node.data.status === "warning") {
    return "Alerta";
  }

  return "Desconhecido";
}

export function InsightsPanel({
  filters,
  summary,
  results,
  onFiltersChange,
  onClearFilters,
  onFocusNode,
}: InsightsPanelProps) {
  const filtersActive = hasActiveFilters(filters);

  return (
    <section className="sidebar__panel">
      <div className="sidebar__panel-head">
        <h2>Busca e resumo</h2>
        <p>Localize dispositivos e acompanhe um panorama rapido do diagrama.</p>
      </div>

      <label className="field">
        <span>Busca geral</span>
        <input
          placeholder="Nome, IP, MAC, marca, local..."
          value={filters.query}
          onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })}
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Tipo</span>
          <select
            className="field-control field-control--select"
            value={filters.deviceType}
            onChange={(event) => onFiltersChange({ ...filters, deviceType: event.target.value })}
          >
            <option value="">Todos</option>
            {deviceCatalog.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Status</span>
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
            <option value="all">Todos</option>
            <option value="active">Ativo</option>
            <option value="inactive">Inativo</option>
            <option value="warning">Alerta</option>
            <option value="unknown">Desconhecido</option>
          </select>
        </label>
      </div>

      <div className="field-row">
        <label className="field">
          <span>Localizacao</span>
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
          <span>Marca</span>
          <input
            placeholder="Ex.: Intelbras"
            value={filters.brand}
            onChange={(event) => onFiltersChange({ ...filters, brand: event.target.value })}
          />
        </label>
      </div>

      {filtersActive && (
        <button type="button" className="primary" onClick={onClearFilters}>
          Limpar filtros
        </button>
      )}

      <div className="sidebar__section">
        <div className="sidebar__section-head">
          <h3>Resumo</h3>
          <span>{summary.totalNodes} itens</span>
        </div>

        <div className="insights-stats">
          <div className="summary-card insight-stat">
            <strong>{summary.activeNodes}</strong>
            <span>Ativos</span>
          </div>
          <div className="summary-card insight-stat">
            <strong>{summary.warningNodes}</strong>
            <span>Alertas</span>
          </div>
          <div className="summary-card insight-stat">
            <strong>{summary.withIpAddress}</strong>
            <span>Com IP</span>
          </div>
          <div className="summary-card insight-stat">
            <strong>{summary.withoutLocation}</strong>
            <span>Sem local</span>
          </div>
        </div>

        <div className="summary-card">
          <strong>Distribuicao por tipo</strong>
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
          <h3>Resultados</h3>
          <span>{results.length}</span>
        </div>

        <div className="asset-list">
          {results.length === 0 && (
            <p className="empty-state">Nenhum dispositivo corresponde aos filtros atuais.</p>
          )}

          {results.map((node) => (
            <div key={node.id} className="project-card result-card">
              <div>
                <strong>{node.data.label}</strong>
                <span>{findCatalogEntry(node.data.deviceType).label}</span>
                <small>
                  {node.data.ipAddress || "Sem IP"} - {node.data.location || "Sem local"} -{" "}
                  {getNodeStatus(node)}
                </small>
              </div>
              <div className="project-card__actions">
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => onFocusNode(node.id)}
                  title="Focar no canvas"
                  aria-label={`Focar em ${node.data.label}`}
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
