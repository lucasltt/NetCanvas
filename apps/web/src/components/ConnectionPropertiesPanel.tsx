import { Check, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n/provider";
import { createDefaultEdgeData } from "../lib/edgePresentation";
import type { DiagramEdge, DiagramEdgeData, DiagramNode, LinkMode, LinkType } from "../types";

interface ConnectionPropertiesPanelProps {
  selectedEdge: DiagramEdge;
  allNodes: DiagramNode[];
  onPreview(edgeId: string, data: DiagramEdgeData): void;
  onApply(edgeId: string, data: DiagramEdgeData): void;
  onDelete(edgeId: string): void;
}

const linkTypeOptions: LinkType[] = ["ethernet", "fiber", "wifi", "vpn", "serial", "power"];
const linkModeOptions: LinkMode[] = ["lan", "wan", "access", "trunk", "uplink"];

export function ConnectionPropertiesPanel({
  selectedEdge,
  allNodes,
  onPreview,
  onApply,
  onDelete,
}: ConnectionPropertiesPanelProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<DiagramEdgeData>(() => createDefaultEdgeData(selectedEdge.data));

  useEffect(() => {
    setDraft(createDefaultEdgeData(selectedEdge.data));
  }, [selectedEdge]);

  const sourceNode = useMemo(
    () => allNodes.find((node) => node.id === selectedEdge.source),
    [allNodes, selectedEdge.source],
  );
  const targetNode = useMemo(
    () => allNodes.find((node) => node.id === selectedEdge.target),
    [allNodes, selectedEdge.target],
  );

  function updateDraft(next: DiagramEdgeData, preview = true) {
    setDraft(next);
    if (preview) {
      onPreview(selectedEdge.id, next);
    }
  }

  return (
    <aside className="properties">
      <div className="properties__header">
        <h2>{t("connection.title")}</h2>
        <p>{t("connection.edgeId", { id: selectedEdge.id })}</p>
      </div>

      <div className="properties__scroll">
        <div className="properties__sections">
          <details className="property-section" open>
            <summary>{t("connection.summary")}</summary>
            <div className="property-section__content">
              <div className="field-row">
                <label className="field field--readonly">
                  <span>{t("connection.from")}</span>
                  <div className="field__value">{sourceNode?.data.label || selectedEdge.source}</div>
                </label>
                <label className="field field--readonly">
                  <span>{t("connection.to")}</span>
                  <div className="field__value">{targetNode?.data.label || selectedEdge.target}</div>
                </label>
              </div>

              <label className="field field--full">
                <span>{t("connection.customLabel")}</span>
                <input
                  value={draft.label ?? ""}
                  placeholder={t("connection.autoLabelHint")}
                  onChange={(event) => updateDraft({ ...draft, label: event.target.value })}
                />
              </label>
            </div>
          </details>

          <details className="property-section" open>
            <summary>{t("connection.linkDetails")}</summary>
            <div className="property-section__content">
              <div className="field-row">
                <label className="field">
                  <span>{t("connection.fromPort")}</span>
                  <input
                    value={draft.sourcePort ?? ""}
                    onChange={(event) => updateDraft({ ...draft, sourcePort: event.target.value })}
                  />
                </label>
                <label className="field">
                  <span>{t("connection.toPort")}</span>
                  <input
                    value={draft.targetPort ?? ""}
                    onChange={(event) => updateDraft({ ...draft, targetPort: event.target.value })}
                  />
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>{t("connection.linkType")}</span>
                  <select
                    className="field-control field-control--select"
                    value={draft.linkType}
                    onChange={(event) =>
                      updateDraft(createDefaultEdgeData({ ...draft, linkType: event.target.value as LinkType }))
                    }
                  >
                    {linkTypeOptions.map((option) => (
                      <option key={option} value={option}>
                        {t(`connection.linkTypes.${option}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>{t("connection.mode")}</span>
                  <select
                    className="field-control field-control--select"
                    value={draft.mode ?? "lan"}
                    onChange={(event) =>
                      updateDraft(createDefaultEdgeData({ ...draft, mode: event.target.value as LinkMode }))
                    }
                  >
                    {linkModeOptions.map((option) => (
                      <option key={option} value={option}>
                        {t(`connection.modes.${option}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>{t("connection.speed")}</span>
                  <input
                    value={draft.speed ?? ""}
                    onChange={(event) => updateDraft({ ...draft, speed: event.target.value })}
                  />
                </label>
                <label className="field">
                  <span>{t("connection.cableType")}</span>
                  <input
                    value={draft.cableType ?? ""}
                    onChange={(event) => updateDraft({ ...draft, cableType: event.target.value })}
                  />
                </label>
              </div>

              <label className="toggle">
                <input
                  type="checkbox"
                  checked={draft.poe ?? false}
                  onChange={(event) => updateDraft({ ...draft, poe: event.target.checked })}
                />
                <span>{t("connection.poe")}</span>
              </label>
            </div>
          </details>

          <details className="property-section">
            <summary>{t("connection.visual")}</summary>
            <div className="property-section__content">
              <label className="field field--full">
                <span>{t("connection.color")}</span>
                <input
                  type="color"
                  value={draft.color ?? "#53d1b6"}
                  onInput={(event) =>
                    updateDraft({ ...draft, color: event.currentTarget.value })
                  }
                />
              </label>

              <label className="toggle">
                <input
                  type="checkbox"
                  checked={draft.animated ?? false}
                  onChange={(event) => updateDraft({ ...draft, animated: event.target.checked })}
                />
                <span>{t("connection.animated")}</span>
              </label>
            </div>
          </details>

          <details className="property-section">
            <summary>{t("connection.notesSection")}</summary>
            <div className="property-section__content">
              <label className="field field--full">
                <span>{t("connection.notes")}</span>
                <textarea
                  rows={4}
                  value={draft.notes ?? ""}
                  onChange={(event) => updateDraft({ ...draft, notes: event.target.value }, false)}
                />
              </label>
            </div>
          </details>
        </div>
      </div>

      <div className="properties__actions">
        <button
          type="button"
          className="primary button-with-icon"
          onClick={() => onApply(selectedEdge.id, draft)}
        >
          <Check size={16} strokeWidth={2.1} />
          <span>{t("connection.applyChanges")}</span>
        </button>
        <button
          type="button"
          className="danger button-with-icon"
          onClick={() => onDelete(selectedEdge.id)}
        >
          <Trash2 size={16} strokeWidth={2.1} />
          <span>{t("connection.removeFromDiagram")}</span>
        </button>
      </div>
    </aside>
  );
}
