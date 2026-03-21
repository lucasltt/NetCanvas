import clsx from "clsx";
import { Boxes, FolderOpen, RotateCcw, Search, Trash2, Wifi } from "lucide-react";
import { useId } from "react";
import { InsightsPanel } from "./InsightsPanel";
import { deviceCatalog, findCatalogEntry } from "../lib/deviceCatalog";
import { iconRegistry } from "../lib/iconRegistry";
import type {
  CustomIconAsset,
  DiagramNode,
  DiagramSummary,
  LocalVersionSnapshot,
  MonitorSettings,
  NetworkInterfaceSuggestion,
  SavedProject,
  ScanDevice,
  ScanOptions,
  SearchFilters,
  SidebarTab,
} from "../types";

interface SidebarProps {
  activeTab: SidebarTab;
  customIcons: CustomIconAsset[];
  projects: SavedProject[];
  currentProjectId?: string;
  scanOptions: ScanOptions;
  scanDevices: ScanDevice[];
  interfaces: NetworkInterfaceSuggestion[];
  isScanning: boolean;
  apiToken: string;
  searchFilters: SearchFilters;
  summary: DiagramSummary;
  filteredNodes: DiagramNode[];
  monitorSettings: MonitorSettings;
  workspaceLabel: string;
  localVersions: LocalVersionSnapshot[];
  lastAutoSavedAt?: string;
  onTabChange(next: SidebarTab): void;
  onScanOptionsChange(next: ScanOptions): void;
  onScan(): void;
  onOpenProject(project: SavedProject): void;
  onDeleteProject(project: SavedProject): void;
  onApiTokenChange(next: string): void;
  onCustomIconUpload(files: FileList | null): void;
  onSearchFiltersChange(next: SearchFilters): void;
  onClearSearchFilters(): void;
  onFocusNode(nodeId: string): void;
  onMonitorSettingsChange(next: MonitorSettings): void;
  onRestoreLocalVersion(versionId: string): void;
}

function startDrag(payload: unknown) {
  return (event: React.DragEvent<HTMLButtonElement | HTMLDivElement>) => {
    event.dataTransfer.setData("application/netchart-node", JSON.stringify(payload));
    event.dataTransfer.effectAllowed = "copy";
  };
}

function formatTimestamp(value?: string) {
  if (!value) {
    return "Ainda nao salvo localmente";
  }

  return new Date(value).toLocaleString("pt-BR");
}

export function Sidebar({
  activeTab,
  customIcons,
  projects,
  currentProjectId,
  scanOptions,
  scanDevices,
  interfaces,
  isScanning,
  apiToken,
  searchFilters,
  summary,
  filteredNodes,
  monitorSettings,
  workspaceLabel,
  localVersions,
  lastAutoSavedAt,
  onTabChange,
  onScanOptionsChange,
  onScan,
  onOpenProject,
  onDeleteProject,
  onApiTokenChange,
  onCustomIconUpload,
  onSearchFiltersChange,
  onClearSearchFilters,
  onFocusNode,
  onMonitorSettingsChange,
  onRestoreLocalVersion,
}: SidebarProps) {
  const uploadInputId = useId();
  const recommendedInterface = interfaces.find((item) => item.isRecommended);

  return (
    <aside className="sidebar">
      <div className="sidebar__tabs sidebar__tabs--four">
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "library" })}
          onClick={() => onTabChange("library")}
        >
          <Boxes size={16} strokeWidth={2.1} />
          <span>Biblioteca</span>
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "scanner" })}
          onClick={() => onTabChange("scanner")}
        >
          <Wifi size={16} strokeWidth={2.1} />
          <span>Scanner</span>
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "insights" })}
          onClick={() => onTabChange("insights")}
        >
          <Search size={16} strokeWidth={2.1} />
          <span>Visao</span>
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "projects" })}
          onClick={() => onTabChange("projects")}
        >
          <FolderOpen size={16} strokeWidth={2.1} />
          <span>Projetos</span>
        </button>
      </div>

      {activeTab === "library" && (
        <section className="sidebar__panel">
          <div className="sidebar__panel-head">
            <h2>Dispositivos</h2>
            <p>Arraste para o canvas central.</p>
          </div>

          <div className="palette-grid">
            {deviceCatalog.map((entry) => {
              const Icon = iconRegistry[entry.icon] ?? iconRegistry[entry.key];

              return (
                <button
                  key={entry.key}
                  type="button"
                  draggable
                  onDragStart={startDrag({ kind: "catalog", deviceType: entry.key })}
                  className="palette-card"
                >
                  <div className="palette-card__icon" aria-hidden="true">
                    {Icon ? <Icon size={18} strokeWidth={2.1} /> : null}
                  </div>
                  <div className="palette-card__content">
                    <strong>{entry.label}</strong>
                    <span>{entry.description}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="sidebar__section">
            <div className="sidebar__section-head">
              <h3>Icones personalizados</h3>
              <span>{customIcons.length}</span>
            </div>

            <input
              id={uploadInputId}
              className="upload-control__input"
              type="file"
              accept=".svg,.png,image/svg+xml,image/png"
              multiple
              onChange={(event) => onCustomIconUpload(event.target.files)}
            />

            <label htmlFor={uploadInputId} className="upload-control upload-control--file">
              <span className="upload-control__title">Enviar SVG ou PNG</span>
              <span className="upload-control__button">Escolher arquivos</span>
              <span className="upload-control__hint">Arquivos em SVG/PNG, multiplos permitidos</span>
            </label>

            <div className="asset-list">
              {customIcons.length === 0 && (
                <p className="empty-state">Os icones enviados ficam disponiveis no painel de propriedades.</p>
              )}
              {customIcons.map((asset) => (
                <div key={asset.id} className="asset-card">
                  <img src={asset.dataUrl} alt={asset.name} />
                  <div>
                    <strong>{asset.name}</strong>
                    <span>{asset.mimeType}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {activeTab === "scanner" && (
        <section className="sidebar__panel">
          <div className="sidebar__panel-head">
            <h2>Descoberta de rede</h2>
            <p>Ping sweep, ARP e mDNS/DNS-SD.</p>
          </div>

          <label className="field">
            <span>Interfaces detectadas</span>
            <select
              className="field-control field-control--select"
              value={scanOptions.cidr}
              onChange={(event) => onScanOptionsChange({ ...scanOptions, cidr: event.target.value })}
            >
              {interfaces.map((item) => (
                <option key={`${item.name}-${item.cidr}`} value={item.cidr}>
                  {item.name} - {item.cidr}
                  {item.isRecommended ? " - recomendada" : item.kind === "virtual" ? " - virtual" : ""}
                </option>
              ))}
            </select>
          </label>

          {recommendedInterface && (
            <div className="summary-card">
              <strong>Rede sugerida</strong>
              <p>
                {recommendedInterface.name} - {recommendedInterface.cidr}
              </p>
            </div>
          )}

          <div className="field">
            <label htmlFor="cidr">CIDR alvo</label>
            <input
              id="cidr"
              list="cidr-suggestions"
              value={scanOptions.cidr}
              onChange={(event) => onScanOptionsChange({ ...scanOptions, cidr: event.target.value })}
            />
            <datalist id="cidr-suggestions">
              {interfaces.map((item) => (
                <option key={`${item.name}-${item.cidr}-manual`} value={item.cidr}>
                  {item.name} - {item.address}
                </option>
              ))}
            </datalist>
          </div>

          <div className="field-row">
            <label className="field">
              <span>Timeout (ms)</span>
              <input
                type="number"
                min={150}
                max={4000}
                value={scanOptions.timeoutMs}
                onChange={(event) =>
                  onScanOptionsChange({ ...scanOptions, timeoutMs: Number(event.target.value) })
                }
              />
            </label>

            <label className="field">
              <span>Max. hosts</span>
              <input
                type="number"
                min={8}
                max={512}
                value={scanOptions.maxHosts}
                onChange={(event) =>
                  onScanOptionsChange({ ...scanOptions, maxHosts: Number(event.target.value) })
                }
              />
            </label>
          </div>

          <label className="toggle">
            <input
              type="checkbox"
              checked={scanOptions.includeMdns}
              onChange={(event) =>
                onScanOptionsChange({ ...scanOptions, includeMdns: event.target.checked })
              }
            />
            <span>Incluir descoberta mDNS / DNS-SD</span>
          </label>

          <div className="sidebar__section">
            <div className="sidebar__section-head">
              <h3>Monitoramento continuo</h3>
              <span>{monitorSettings.enabled ? "Ativo" : "Desligado"}</span>
            </div>

            <label className="toggle">
              <input
                type="checkbox"
                checked={monitorSettings.enabled}
                onChange={(event) =>
                  onMonitorSettingsChange({
                    ...monitorSettings,
                    enabled: event.target.checked,
                  })
                }
              />
              <span>Atualizar status periodicamente</span>
            </label>

            <label className="field">
              <span>Intervalo (segundos)</span>
              <input
                type="number"
                min={15}
                max={900}
                value={monitorSettings.intervalSec}
                onChange={(event) =>
                  onMonitorSettingsChange({
                    ...monitorSettings,
                    intervalSec: Math.max(15, Number(event.target.value) || 15),
                  })
                }
              />
            </label>

            <label className="toggle">
              <input
                type="checkbox"
                checked={monitorSettings.syncIpByMac}
                onChange={(event) =>
                  onMonitorSettingsChange({
                    ...monitorSettings,
                    syncIpByMac: event.target.checked,
                  })
                }
              />
              <span>Atualizar IP automaticamente pelo MAC</span>
            </label>

            <div className="summary-card">
              <strong>Ultima rodada</strong>
              <p>{formatTimestamp(monitorSettings.lastRunAt)}</p>
            </div>
          </div>

          <button type="button" className="primary" onClick={onScan} disabled={isScanning}>
            {isScanning ? "Escaneando..." : "Executar varredura"}
          </button>

          <div className="asset-list scanner-results">
            {scanDevices.length === 0 && (
              <p className="empty-state">
                Nenhum resultado ainda. Os dispositivos encontrados poderao ser arrastados para o diagrama.
              </p>
            )}
            {scanDevices.map((device) => (
              <div
                key={device.id}
                className="scan-card"
                draggable
                onDragStart={startDrag({ kind: "scan", device })}
              >
                <strong>{device.hostname || device.ipAddress}</strong>
                <span>{device.ipAddress}</span>
                <span className="scan-card__type">
                  Tipo sugerido: {findCatalogEntry(device.typeHint ?? "computer").label}
                </span>
                {device.vendorHint && <span>{device.vendorHint}</span>}
                <small>
                  {device.macAddress || "MAC nao identificado"} - {device.discoverySources.join(", ")}
                </small>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === "insights" && (
        <InsightsPanel
          filters={searchFilters}
          summary={summary}
          results={filteredNodes}
          onFiltersChange={onSearchFiltersChange}
          onClearFilters={onClearSearchFilters}
          onFocusNode={onFocusNode}
        />
      )}

      {activeTab === "projects" && (
        <section className="sidebar__panel">
          <div className="sidebar__panel-head">
            <h2>Projetos salvos</h2>
            <p>Persistidos no backend SQLite e com rascunho local automatico.</p>
          </div>

          <div className="summary-card">
            <strong>Auto-save local</strong>
            <p>{workspaceLabel}</p>
            <p>Ultimo rascunho: {formatTimestamp(lastAutoSavedAt)}</p>
          </div>

          <label className="field">
            <span>Token da API</span>
            <input
              type="password"
              placeholder="Opcional"
              value={apiToken}
              onChange={(event) => onApiTokenChange(event.target.value)}
            />
          </label>

          <div className="sidebar__section">
            <div className="sidebar__section-head">
              <h3>Historico local</h3>
              <span>{localVersions.length}</span>
            </div>

            <div className="asset-list">
              {localVersions.length === 0 && (
                <p className="empty-state">As versoes locais aparecerao aqui automaticamente.</p>
              )}

              {localVersions.map((version) => (
                <div key={version.id} className="project-card">
                  <div>
                    <strong>{version.label}</strong>
                    <span>{formatTimestamp(version.savedAt)}</span>
                    <small>{version.document.nodes.length} dispositivos</small>
                  </div>
                  <div className="project-card__actions project-card__actions--single">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onRestoreLocalVersion(version.id)}
                      title="Restaurar versao local"
                      aria-label={`Restaurar ${version.label}`}
                    >
                      <RotateCcw size={16} strokeWidth={2.1} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sidebar__section">
            <div className="sidebar__section-head">
              <h3>Projetos no backend</h3>
              <span>{projects.length}</span>
            </div>

            <div className="asset-list">
              {projects.length === 0 && <p className="empty-state">Nenhum projeto salvo no momento.</p>}
              {projects.map((project) => (
                <div
                  key={project.id}
                  className={clsx("project-card", { "is-active": currentProjectId === project.id })}
                >
                  <div>
                    <strong>{project.name}</strong>
                    <span>{project.description || "Sem descricao"}</span>
                    <small>{new Date(project.updatedAt).toLocaleString("pt-BR")}</small>
                  </div>
                  <div className="project-card__actions project-card__actions--pair">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onOpenProject(project)}
                      title="Abrir projeto"
                      aria-label={`Abrir ${project.name}`}
                    >
                      <FolderOpen size={16} strokeWidth={2.1} />
                    </button>
                    <button
                      type="button"
                      className="icon-button danger"
                      onClick={() => onDeleteProject(project)}
                      title="Excluir projeto"
                      aria-label={`Excluir ${project.name}`}
                    >
                      <Trash2 size={16} strokeWidth={2.1} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </aside>
  );
}
