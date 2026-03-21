import clsx from "clsx";
import { useId } from "react";
import { deviceCatalog, findCatalogEntry } from "../lib/deviceCatalog";
import type {
  CustomIconAsset,
  NetworkInterfaceSuggestion,
  SavedProject,
  ScanDevice,
  ScanOptions,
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
  onTabChange(next: SidebarTab): void;
  onScanOptionsChange(next: ScanOptions): void;
  onScan(): void;
  onOpenProject(project: SavedProject): void;
  onDeleteProject(project: SavedProject): void;
  onApiTokenChange(next: string): void;
  onCustomIconUpload(files: FileList | null): void;
}

function startDrag(payload: unknown) {
  return (event: React.DragEvent<HTMLButtonElement | HTMLDivElement>) => {
    event.dataTransfer.setData("application/netchart-node", JSON.stringify(payload));
    event.dataTransfer.effectAllowed = "copy";
  };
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
  onTabChange,
  onScanOptionsChange,
  onScan,
  onOpenProject,
  onDeleteProject,
  onApiTokenChange,
  onCustomIconUpload,
}: SidebarProps) {
  const uploadInputId = useId();
  const recommendedInterface = interfaces.find((item) => item.isRecommended);

  return (
    <aside className="sidebar">
      <div className="sidebar__tabs">
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "library" })}
          onClick={() => onTabChange("library")}
        >
          Biblioteca
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "scanner" })}
          onClick={() => onTabChange("scanner")}
        >
          Scanner
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "projects" })}
          onClick={() => onTabChange("projects")}
        >
          Projetos
        </button>
      </div>

      {activeTab === "library" && (
        <section className="sidebar__panel">
          <div className="sidebar__panel-head">
            <h2>Dispositivos</h2>
            <p>Arraste para o canvas central.</p>
          </div>

          <div className="palette-grid">
            {deviceCatalog.map((entry) => (
              <button
                key={entry.key}
                type="button"
                draggable
                onDragStart={startDrag({ kind: "catalog", deviceType: entry.key })}
                className="palette-card"
              >
                <strong>{entry.label}</strong>
                <span>{entry.description}</span>
              </button>
            ))}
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

      {activeTab === "projects" && (
        <section className="sidebar__panel">
          <div className="sidebar__panel-head">
            <h2>Projetos salvos</h2>
            <p>Persistidos no backend SQLite.</p>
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
                <div className="project-card__actions">
                  <button type="button" onClick={() => onOpenProject(project)}>
                    Abrir
                  </button>
                  <button type="button" className="danger" onClick={() => onDeleteProject(project)}>
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </aside>
  );
}
