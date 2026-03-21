import {
  Braces,
  FileImage,
  FilePlus2,
  FileText,
  FolderUp,
  Grid3x3,
  Image,
  LayoutGrid,
  MoonStar,
  Redo2,
  Save,
  Undo2,
  WandSparkles,
} from "lucide-react";
import type { ExportKind, ThemeMode } from "../types";

interface ToolbarProps {
  projectName: string;
  theme: ThemeMode;
  version: string;
  lastSavedLabel: string;
  showGrid: boolean;
  snapToGrid: boolean;
  canUndo: boolean;
  canRedo: boolean;
  busy?: boolean;
  onProjectNameChange(next: string): void;
  onSave(): void;
  onNew(): void;
  onUndo(): void;
  onRedo(): void;
  onAutoLayout(): void;
  onExport(kind: ExportKind): void;
  onImport(): void;
  onToggleTheme(): void;
  onToggleGrid(): void;
  onToggleSnap(): void;
}

export function Toolbar({
  projectName,
  theme,
  version,
  lastSavedLabel,
  showGrid,
  snapToGrid,
  canUndo,
  canRedo,
  busy,
  onProjectNameChange,
  onSave,
  onNew,
  onUndo,
  onRedo,
  onAutoLayout,
  onExport,
  onImport,
  onToggleTheme,
  onToggleGrid,
  onToggleSnap,
}: ToolbarProps) {
  return (
    <header className="toolbar">
      <div className="toolbar__identity">
        <span className="eyebrow">NetChart</span>
        <input
          className="toolbar__title"
          value={projectName}
          onChange={(event) => onProjectNameChange(event.target.value)}
          aria-label="Nome do projeto"
        />
      </div>

      <div className="toolbar__actions">
        <div className="toolbar__group" aria-label="Projeto">
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onNew}
            title="Novo projeto"
            aria-label="Novo projeto"
          >
            <FilePlus2 size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onSave}
            disabled={busy}
            title={busy ? "Salvando projeto" : "Salvar projeto"}
            aria-label={busy ? "Salvando projeto" : "Salvar projeto"}
          >
            <Save size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onImport}
            title="Importar JSON"
            aria-label="Importar JSON"
          >
            <FolderUp size={17} strokeWidth={2.1} />
          </button>
        </div>

        <div className="toolbar__group" aria-label="Edicao">
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Desfazer"
            aria-label="Desfazer"
          >
            <Undo2 size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Refazer"
            aria-label="Refazer"
          >
            <Redo2 size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onAutoLayout}
            title="Auto layout"
            aria-label="Auto layout"
          >
            <WandSparkles size={17} strokeWidth={2.1} />
          </button>
        </div>

        <div className="toolbar__group toolbar__export" aria-label="Exportacao">
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={() => onExport("png")}
            title="Exportar PNG"
            aria-label="Exportar PNG"
          >
            <Image size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={() => onExport("svg")}
            title="Exportar SVG"
            aria-label="Exportar SVG"
          >
            <FileImage size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={() => onExport("pdf")}
            title="Exportar PDF"
            aria-label="Exportar PDF"
          >
            <FileText size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={() => onExport("json")}
            title="Exportar JSON"
            aria-label="Exportar JSON"
          >
            <Braces size={17} strokeWidth={2.1} />
          </button>
        </div>

        <div className="toolbar__group" aria-label="Visualizacao">
          <button
            type="button"
            className={`toolbar__icon-button ${showGrid ? "is-active" : ""}`}
            onClick={onToggleGrid}
            title="Alternar grid"
            aria-label="Alternar grid"
          >
            <Grid3x3 size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className={`toolbar__icon-button ${snapToGrid ? "is-active" : ""}`}
            onClick={onToggleSnap}
            title="Alternar snap"
            aria-label="Alternar snap"
          >
            <LayoutGrid size={17} strokeWidth={2.1} />
          </button>
          <button
            type="button"
            className="toolbar__icon-button"
            onClick={onToggleTheme}
            title={theme === "dark" ? "Trocar para tema claro" : "Trocar para tema escuro"}
            aria-label={theme === "dark" ? "Trocar para tema claro" : "Trocar para tema escuro"}
          >
            <MoonStar size={17} strokeWidth={2.1} />
          </button>
        </div>

        <div className="toolbar__meta" aria-label="Informacoes do projeto">
          <strong>{version}</strong>
          <span>{lastSavedLabel}</span>
        </div>
      </div>

    </header>
  );
}
