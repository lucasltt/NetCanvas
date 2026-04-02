import {
  Braces,
  FileImage,
  FilePlus2,
  FileText,
  FolderUp,
  Grid3x3,
  Image,
  LayoutGrid,
  List,
  MoonStar,
  Redo2,
  Save,
  Undo2,
  WandSparkles,
} from "lucide-react";
import { useI18n } from "../i18n/provider";
import type { AutoLayoutMode, ExportKind, ThemeMode } from "../types";

interface ToolbarProps {
  projectName: string;
  theme: ThemeMode;
  version: string;
  lastSavedLabel: string;
  showGrid: boolean;
  snapToGrid: boolean;
  showLegend: boolean;
  canUndo: boolean;
  canRedo: boolean;
  busy?: boolean;
  autoLayoutMode: AutoLayoutMode;
  onProjectNameChange(next: string): void;
  onSave(): void;
  onNew(): void;
  onUndo(): void;
  onRedo(): void;
  onAutoLayout(): void;
  onAutoLayoutModeChange(mode: AutoLayoutMode): void;
  onExport(kind: ExportKind): void;
  onImport(): void;
  onToggleTheme(): void;
  onToggleGrid(): void;
  onToggleSnap(): void;
  onToggleLegend(): void;
}

export function Toolbar({
  projectName,
  theme,
  version,
  lastSavedLabel,
  showGrid,
  snapToGrid,
  showLegend,
  canUndo,
  canRedo,
  busy,
  autoLayoutMode,
  onProjectNameChange,
  onSave,
  onNew,
  onUndo,
  onRedo,
  onAutoLayout,
  onAutoLayoutModeChange,
  onExport,
  onImport,
  onToggleTheme,
  onToggleGrid,
  onToggleSnap,
  onToggleLegend,
}: ToolbarProps) {
  const { t } = useI18n();

  return (
    <header className="toolbar">
      <div className="toolbar__identity">
        <span className="eyebrow">NetCanvas</span>
        <input
          className="toolbar__title"
          value={projectName}
          onChange={(event) => onProjectNameChange(event.target.value)}
          aria-label={t("toolbar.projectName")}
        />
      </div>

      <div className="toolbar__actions">
        <div className="toolbar__group" aria-label={t("toolbar.projectGroup")}>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onNew}
            title={t("toolbar.newProject")}
            aria-label={t("toolbar.newProject")}
          >
            <FilePlus2 size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onSave}
            disabled={busy}
            title={busy ? t("toolbar.savingProject") : t("toolbar.saveProject")}
            aria-label={busy ? t("toolbar.savingProject") : t("toolbar.saveProject")}
          >
            <Save size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onImport}
            title={t("toolbar.importJson")}
            aria-label={t("toolbar.importJson")}
          >
            <FolderUp size={17} strokeWidth={2.1} />
          </button>
        </div>

        <div className="toolbar__group" aria-label={t("toolbar.editingGroup")}>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onUndo}
            disabled={!canUndo}
            title={t("toolbar.undo")}
            aria-label={t("toolbar.undo")}
          >
            <Undo2 size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onRedo}
            disabled={!canRedo}
            title={t("toolbar.redo")}
            aria-label={t("toolbar.redo")}
          >
            <Redo2 size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onAutoLayout}
            title={t("toolbar.autoLayout")}
            aria-label={t("toolbar.autoLayout")}
          >
            <WandSparkles size={17} strokeWidth={2.1} />
          </button>
          <select
            className="toolbar__layout-select"
            value={autoLayoutMode}
            onChange={(event) => onAutoLayoutModeChange(event.target.value as AutoLayoutMode)}
            title={t("toolbar.autoLayoutMode")}
            aria-label={t("toolbar.autoLayoutMode")}
          >
            <option value="minimalCrossing">{t("toolbar.autoLayoutMinimalCrossing")}</option>
            <option value="compact">{t("toolbar.autoLayoutCompact")}</option>
          </select>
        </div>

        <div className="toolbar__group toolbar__export" aria-label={t("toolbar.exportGroup")}>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={() => onExport("png")}
            title={t("toolbar.exportPng")}
            aria-label={t("toolbar.exportPng")}
          >
            <Image size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={() => onExport("svg")}
            title={t("toolbar.exportSvg")}
            aria-label={t("toolbar.exportSvg")}
          >
            <FileImage size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={() => onExport("pdf")}
            title={t("toolbar.exportPdf")}
            aria-label={t("toolbar.exportPdf")}
          >
            <FileText size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={() => onExport("json")}
            title={t("toolbar.exportJson")}
            aria-label={t("toolbar.exportJson")}
          >
            <Braces size={17} strokeWidth={2.1} />
          </button>
        </div>

        <div className="toolbar__group" aria-label={t("toolbar.viewGroup")}>
          <button
            type="button"
            className={`toolbar__icon-button ${showGrid ? "is-active" : ""}`}
            onClick={onToggleGrid}
            title={t("toolbar.toggleGrid")}
            aria-label={t("toolbar.toggleGrid")}
          >
            <Grid3x3 size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className={`toolbar__icon-button ${snapToGrid ? "is-active" : ""}`}
            onClick={onToggleSnap}
            title={t("toolbar.toggleSnap")}
            aria-label={t("toolbar.toggleSnap")}
          >
            <LayoutGrid size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className={`toolbar__icon-button ${showLegend ? "is-active" : ""}`}
            onClick={onToggleLegend}
            title={t("toolbar.toggleLegend")}
            aria-label={t("toolbar.toggleLegend")}
          >
            <List size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onToggleTheme}
            title={theme === "dark" ? t("toolbar.switchToLight") : t("toolbar.switchToDark")}
            aria-label={theme === "dark" ? t("toolbar.switchToLight") : t("toolbar.switchToDark")}
          >
            <MoonStar size={17} strokeWidth={2.1} />
          </button>
        </div>

        <div className="toolbar__meta" aria-label={t("toolbar.projectInfo")}>
          <strong>{version}</strong>
          <span>{lastSavedLabel}</span>
        </div>
      </div>

    </header>
  );
}
