import clsx from "clsx";
import { Boxes, FolderOpen, Link2, RotateCcw, Search, SlidersHorizontal, Trash2, Wifi } from "lucide-react";
import { useId, useMemo } from "react";
import { CatalogManagerPanel } from "./CatalogManagerPanel";
import { InsightsPanel } from "./InsightsPanel";
import { useI18n } from "../i18n/provider";
import { deviceCatalog as baseDeviceCatalog, findCatalogEntry, type DeviceCatalogEntry } from "../lib/deviceCatalog";
import { iconRegistry } from "../lib/iconRegistry";
import { validateScannerCidr } from "../lib/networkValidation";
import type {
  CustomIconAsset,
  DeviceProfile,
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
  deviceCatalog: DeviceCatalogEntry[];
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
  knownMacAddresses: string[];
  onTabChange(next: SidebarTab): void;
  onScanOptionsChange(next: ScanOptions): void;
  onScan(): void;
  onOpenProject(project: SavedProject): void;
  onDeleteProject(project: SavedProject): void;
  onCopyProjectViewLink(project: SavedProject): void;
  onApiTokenChange(next: string): void;
  onCustomIconUpload(files: FileList | null): void;
  onSearchFiltersChange(next: SearchFilters): void;
  onClearSearchFilters(): void;
  onFocusNode(nodeId: string): void;
  onExportInventory(kind: "csv" | "pdf"): void;
  onMonitorSettingsChange(next: MonitorSettings): void;
  onRestoreLocalVersion(versionId: string): void;
  onUpsertDeviceProfile(profile: DeviceProfile): void;
  onDeleteDeviceProfile(key: string): void;
}

function startDrag(payload: unknown) {
  return (event: React.DragEvent<HTMLButtonElement | HTMLDivElement>) => {
    event.dataTransfer.setData("application/netcanvas-node", JSON.stringify(payload));
    event.dataTransfer.effectAllowed = "copy";
  };
}

export function Sidebar({
  activeTab,
  deviceCatalog,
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
  knownMacAddresses,
  onTabChange,
  onScanOptionsChange,
  onScan,
  onOpenProject,
  onDeleteProject,
  onCopyProjectViewLink,
  onApiTokenChange,
  onCustomIconUpload,
  onSearchFiltersChange,
  onClearSearchFilters,
  onFocusNode,
  onExportInventory,
  onMonitorSettingsChange,
  onRestoreLocalVersion,
  onUpsertDeviceProfile,
  onDeleteDeviceProfile,
}: SidebarProps) {
  const { t, formatDateTime } = useI18n();
  const uploadInputId = useId();
  const recommendedInterface = interfaces.find((item) => item.isRecommended);
  const formatTimestamp = (value?: string) => formatDateTime(value);
  const scanCidrIssues = useMemo(() => validateScannerCidr(scanOptions.cidr), [scanOptions.cidr]);
  const scanHasBlockingIssue = scanCidrIssues.some((issue) => issue.tone === "error");
  const scanCidrIssue = scanCidrIssues[0];
  const knownMacSet = useMemo(() => new Set(knownMacAddresses), [knownMacAddresses]);

  return (
    <aside className="sidebar">
      <div className="sidebar__tabs sidebar__tabs--five">
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "library" })}
          onClick={() => onTabChange("library")}
        >
          <Boxes size={16} strokeWidth={2.1} />
          <span>{t("sidebar.tabs.library")}</span>
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "scanner" })}
          onClick={() => onTabChange("scanner")}
        >
          <Wifi size={16} strokeWidth={2.1} />
          <span>{t("sidebar.tabs.scanner")}</span>
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "insights" })}
          onClick={() => onTabChange("insights")}
        >
          <Search size={16} strokeWidth={2.1} />
          <span>{t("sidebar.tabs.insights")}</span>
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "projects" })}
          onClick={() => onTabChange("projects")}
        >
          <FolderOpen size={16} strokeWidth={2.1} />
          <span>{t("sidebar.tabs.projects")}</span>
        </button>
        <button
          type="button"
          className={clsx({ "is-active": activeTab === "catalog" })}
          onClick={() => onTabChange("catalog")}
        >
          <SlidersHorizontal size={16} strokeWidth={2.1} />
          <span>{t("sidebar.tabs.catalog")}</span>
        </button>
      </div>

      {activeTab === "library" && (
        <section className="sidebar__panel">
          <div className="sidebar__panel-head">
            <h2>{t("sidebar.library.title")}</h2>
            <p>{t("sidebar.library.subtitle")}</p>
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
              <h3>{t("sidebar.library.customIcons")}</h3>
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
              <span className="upload-control__title">{t("sidebar.library.uploadTitle")}</span>
              <span className="upload-control__button">{t("sidebar.library.chooseFiles")}</span>
              <span className="upload-control__hint">{t("sidebar.library.uploadHint")}</span>
            </label>

            <div className="asset-list">
              {customIcons.length === 0 && (
                <p className="empty-state">{t("sidebar.library.noIcons")}</p>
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
            <h2>{t("sidebar.scanner.title")}</h2>
            <p>{t("sidebar.scanner.subtitle")}</p>
          </div>

          <label className="field">
            <span>{t("sidebar.scanner.interfaces")}</span>
            <select
              className="field-control field-control--select"
              value={scanOptions.cidr}
              onChange={(event) => onScanOptionsChange({ ...scanOptions, cidr: event.target.value })}
            >
              {interfaces.map((item) => (
                <option key={`${item.name}-${item.cidr}`} value={item.cidr}>
                  {item.name} - {item.cidr}
                  {item.isRecommended
                    ? ` - ${t("sidebar.scanner.recommended")}`
                    : item.kind === "virtual"
                      ? ` - ${t("sidebar.scanner.virtual")}`
                      : ""}
                </option>
              ))}
            </select>
          </label>

          {recommendedInterface && (
            <div className="summary-card">
              <strong>{t("sidebar.scanner.suggestedNetwork")}</strong>
              <p>
                {recommendedInterface.name} - {recommendedInterface.cidr}
              </p>
            </div>
          )}

          <div className={clsx("field", {
            "is-invalid": scanHasBlockingIssue,
            "is-warning": scanCidrIssues.some((issue) => issue.tone === "warning"),
          })}>
            <label htmlFor="cidr">{t("sidebar.scanner.targetCidr")}</label>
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
            {scanCidrIssue && (
              <small className={`field__hint field__hint--${scanCidrIssue.tone}`}>
                {t(scanCidrIssue.key, scanCidrIssue.params)}
              </small>
            )}
          </div>

          <div className="field-row">
            <label className="field">
              <span>{t("sidebar.scanner.timeout")}</span>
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
              <span>{t("sidebar.scanner.maxHosts")}</span>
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
            <span>{t("sidebar.scanner.includeMdns")}</span>
          </label>

          <div className="sidebar__section">
            <div className="sidebar__section-head">
              <h3>{t("sidebar.scanner.monitoringTitle")}</h3>
              <span>{monitorSettings.enabled ? t("sidebar.scanner.enabled") : t("sidebar.scanner.disabled")}</span>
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
              <span>{t("sidebar.scanner.updateStatus")}</span>
            </label>

            <label className="field">
              <span>{t("sidebar.scanner.interval")}</span>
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
              <span>{t("sidebar.scanner.syncIpByMac")}</span>
            </label>

            <div className="summary-card">
              <strong>{t("sidebar.scanner.lastRun")}</strong>
              <p>{formatTimestamp(monitorSettings.lastRunAt)}</p>
            </div>
          </div>

          <button
            type="button"
            className="primary"
            onClick={onScan}
            disabled={isScanning || scanHasBlockingIssue}
          >
            {isScanning ? t("sidebar.scanner.scanning") : t("sidebar.scanner.run")}
          </button>

          <div className="asset-list scanner-results">
            {scanDevices.length === 0 && (
              <p className="empty-state">{t("sidebar.scanner.noResults")}</p>
            )}
            {scanDevices.map((device) => {
              const entry = findCatalogEntry(device.typeHint ?? "computer", deviceCatalog);
              const ScanIcon = iconRegistry[entry.icon] ?? iconRegistry[entry.key];
              const normalizedMac = device.macAddress?.replace(/-/g, ":").toUpperCase();
              const isInProject = normalizedMac ? knownMacSet.has(normalizedMac) : false;
              const membershipTone = isInProject ? "is-added" : "is-new";
              const membershipText = isInProject
                ? t("sidebar.scanner.alreadyInProject")
                : t("sidebar.scanner.notInProject");

              return (
                <div
                  key={device.id}
                  className="scan-card"
                  draggable
                  onDragStart={startDrag({ kind: "scan", device })}
                >
                  <div className="scan-card__head">
                    <div className="palette-card__icon scan-card__icon" aria-hidden="true">
                      {ScanIcon ? <ScanIcon size={18} strokeWidth={2.1} /> : null}
                    </div>
                    <div className="scan-card__content">
                      <strong>{device.suggestedLabel || device.hostname || device.ipAddress}</strong>
                      {device.hostname &&
                        device.hostname !== device.suggestedLabel &&
                        device.hostname !== device.ipAddress && <span>{device.hostname}</span>}
                      <span>{device.ipAddress}</span>
                    </div>
                    {normalizedMac && (
                      <span
                        className={`scan-card__membership ${membershipTone}`}
                        title={membershipText}
                        aria-label={membershipText}
                      >
                        {isInProject ? "OK" : "+"}
                      </span>
                    )}
                  </div>

                  <span className="scan-card__type">
                    {t("sidebar.scanner.suggestedType")}: {entry.label}
                  </span>
                  {device.vendorHint && <span>{device.vendorHint}</span>}
                  {device.profileConfidence !== undefined && (
                    <span>
                      {t("sidebar.scanner.confidence")}: {Math.round(device.profileConfidence * 100)}%
                    </span>
                  )}
                  {device.profileSummary && (
                    <span>
                      {t("sidebar.scanner.profile")}: {device.profileSummary}
                    </span>
                  )}
                  {device.openPorts && device.openPorts.length > 0 && (
                    <span>
                      {t("sidebar.scanner.openPorts")}: {device.openPorts.join(", ")}
                    </span>
                  )}
                  {device.serviceHints && device.serviceHints.length > 0 && (
                    <span>
                      {t("sidebar.scanner.services")}: {device.serviceHints.join(", ")}
                    </span>
                  )}
                  <small>
                    {device.macAddress || t("sidebar.scanner.macUnknown")} - {device.discoverySources.join(", ")}
                  </small>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === "insights" && (
        <InsightsPanel
          deviceCatalog={deviceCatalog}
          filters={searchFilters}
          summary={summary}
          results={filteredNodes}
          onFiltersChange={onSearchFiltersChange}
          onClearFilters={onClearSearchFilters}
          onFocusNode={onFocusNode}
          onExportInventory={onExportInventory}
        />
      )}

      {activeTab === "projects" && (
        <section className="sidebar__panel">
          <div className="sidebar__panel-head">
            <h2>{t("sidebar.projects.title")}</h2>
            <p>{t("sidebar.projects.subtitle")}</p>
          </div>

          <div className="summary-card">
            <strong>{t("sidebar.projects.draftTitle")}</strong>
            <p>{workspaceLabel}</p>
            <p>{t("sidebar.projects.lastDraft", { date: formatTimestamp(lastAutoSavedAt) })}</p>
          </div>

          <div className="sidebar__section">
            <details className="property-section sidebar-disclosure">
              <summary>{t("sidebar.projects.apiAccess")}</summary>
              <div className="property-section__content">
                <label className="field">
                  <span>{t("sidebar.projects.accessKey")}</span>
                  <input
                    type="password"
                    placeholder={t("sidebar.projects.optional")}
                    value={apiToken}
                    onChange={(event) => onApiTokenChange(event.target.value)}
                  />
                  <small className="field__hint">{t("sidebar.projects.apiAccessHint")}</small>
                </label>
              </div>
            </details>
          </div>

          <div className="sidebar__section">
            <div className="sidebar__section-head">
              <h3>{t("sidebar.projects.recentVersions")}</h3>
              <span>{localVersions.length}</span>
            </div>

            <div className="asset-list">
              {localVersions.length === 0 && (
                <p className="empty-state">{t("sidebar.projects.noVersions")}</p>
              )}

              {localVersions.map((version) => (
                <div key={version.id} className="project-card">
                  <div>
                    <strong>{version.label}</strong>
                    <span>{formatTimestamp(version.savedAt)}</span>
                    <small>{t("sidebar.projects.devicesCount", { count: version.document.nodes.length })}</small>
                  </div>
                  <div className="project-card__actions project-card__actions--single">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onRestoreLocalVersion(version.id)}
                      title={t("sidebar.projects.restoreVersion")}
                      aria-label={t("sidebar.projects.restoreVersion")}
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
              <h3>{t("sidebar.projects.savedProjects")}</h3>
              <span>{projects.length}</span>
            </div>

            <div className="asset-list">
              {projects.length === 0 && <p className="empty-state">{t("sidebar.projects.noProjects")}</p>}
              {projects.map((project) => (
                <div
                  key={project.id}
                  className={clsx("project-card", { "is-active": currentProjectId === project.id })}
                >
                  <div>
                    <strong>{project.name}</strong>
                    <span>{project.description || t("sidebar.projects.noDescription")}</span>
                    <small>{formatTimestamp(project.updatedAt)}</small>
                  </div>
                  <div className="project-card__actions project-card__actions--pair">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onOpenProject(project)}
                      title={t("sidebar.projects.openProject")}
                      aria-label={t("sidebar.projects.openProject")}
                    >
                      <FolderOpen size={16} strokeWidth={2.1} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onCopyProjectViewLink(project)}
                      title={t("sidebar.projects.copyViewLink")}
                      aria-label={t("sidebar.projects.copyViewLink")}
                    >
                      <Link2 size={16} strokeWidth={2.1} />
                    </button>
                    <button
                      type="button"
                      className="icon-button danger"
                      onClick={() => onDeleteProject(project)}
                      title={t("sidebar.projects.deleteProject")}
                      aria-label={t("sidebar.projects.deleteProject")}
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

      {activeTab === "catalog" && (
        <CatalogManagerPanel
          profiles={deviceCatalog}
          baseProfiles={baseDeviceCatalog}
          onUpsertProfile={onUpsertDeviceProfile}
          onDeleteProfile={onDeleteDeviceProfile}
        />
      )}
    </aside>
  );
}
