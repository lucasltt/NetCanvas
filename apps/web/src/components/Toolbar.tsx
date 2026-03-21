import type { ExportKind, ThemeMode } from "../types";

interface ToolbarProps {
  projectName: string;
  theme: ThemeMode;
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
        <button type="button" onClick={onNew}>
          Novo
        </button>
        <button type="button" onClick={onSave} disabled={busy}>
          {busy ? "Salvando..." : "Salvar"}
        </button>
        <button type="button" onClick={onUndo} disabled={!canUndo}>
          Desfazer
        </button>
        <button type="button" onClick={onRedo} disabled={!canRedo}>
          Refazer
        </button>
        <button type="button" onClick={onAutoLayout}>
          Auto layout
        </button>
        <button type="button" onClick={onImport}>
          Importar JSON
        </button>
        <div className="toolbar__export">
          <button type="button" onClick={() => onExport("png")}>
            PNG
          </button>
          <button type="button" onClick={() => onExport("svg")}>
            SVG
          </button>
          <button type="button" onClick={() => onExport("pdf")}>
            PDF
          </button>
          <button type="button" onClick={() => onExport("json")}>
            JSON
          </button>
        </div>
        <button type="button" onClick={onToggleGrid} className={showGrid ? "is-active" : ""}>
          Grid
        </button>
        <button type="button" onClick={onToggleSnap} className={snapToGrid ? "is-active" : ""}>
          Snap
        </button>
        <button type="button" onClick={onToggleTheme}>
          {theme === "dark" ? "Tema claro" : "Tema escuro"}
        </button>
      </div>

    </header>
  );
}
