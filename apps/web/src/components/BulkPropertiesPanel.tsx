import { Check, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n/provider";
import { locationSuggestions, type DeviceCatalogEntry } from "../lib/deviceCatalog";
import type { DeviceStatus, DiagramNode } from "../types";

export interface BulkNodeUpdateDraft {
  deviceType: string;
  status: "" | DeviceStatus;
  location: string;
  applyLocation: boolean;
  groupTag: string;
  applyGroupTag: boolean;
  fillColor: string;
  applyFillColor: boolean;
  accentColor: string;
  applyAccentColor: boolean;
  showLabelMode: "keep" | "show" | "hide";
}

interface BulkPropertiesPanelProps {
  deviceCatalog: DeviceCatalogEntry[];
  selectedNodes: DiagramNode[];
  onApply(nodeIds: string[], draft: BulkNodeUpdateDraft): void;
  onDelete(nodeIds: string[]): void;
}

const defaultDraft: BulkNodeUpdateDraft = {
  deviceType: "",
  status: "",
  location: "",
  applyLocation: false,
  groupTag: "",
  applyGroupTag: false,
  fillColor: "#1e2434",
  applyFillColor: false,
  accentColor: "#60a5fa",
  applyAccentColor: false,
  showLabelMode: "keep",
};

export function BulkPropertiesPanel({
  deviceCatalog,
  selectedNodes,
  onApply,
  onDelete,
}: BulkPropertiesPanelProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<BulkNodeUpdateDraft>(() => ({
    ...defaultDraft,
    fillColor: selectedNodes[0]?.data.fillColor ?? defaultDraft.fillColor,
    accentColor: selectedNodes[0]?.data.accentColor ?? defaultDraft.accentColor,
  }));

  useEffect(() => {
    setDraft({
      ...defaultDraft,
      fillColor: selectedNodes[0]?.data.fillColor ?? defaultDraft.fillColor,
      accentColor: selectedNodes[0]?.data.accentColor ?? defaultDraft.accentColor,
    });
  }, [selectedNodes]);

  const nodeIds = useMemo(() => selectedNodes.map((node) => node.id), [selectedNodes]);
  const deviceCount = useMemo(
    () => selectedNodes.filter((node) => node.type !== "groupNode").length,
    [selectedNodes],
  );
  const groupCount = selectedNodes.length - deviceCount;
  const hasDevices = deviceCount > 0;
  const hasGroups = groupCount > 0;
  const mixedSelection = hasDevices && hasGroups;
  const availableTypes = useMemo(
    () =>
      deviceCatalog.filter((entry) =>
        hasGroups && !hasDevices ? entry.nodeType === "groupNode" : entry.nodeType !== "groupNode",
      ),
    [deviceCatalog, hasDevices, hasGroups],
  );

  return (
    <aside className="properties">
      <div className="properties__header">
        <h2>{t("bulk.title")}</h2>
        <p>{t("bulk.subtitle", { count: selectedNodes.length })}</p>
      </div>

      <div className="properties__scroll">
        <div className="properties__sections">
          <div className="summary-card">
            <strong>{t("bulk.summary")}</strong>
            <p>
              {t("bulk.deviceCount", { count: deviceCount })} · {t("bulk.groupCount", { count: groupCount })}
            </p>
          </div>

          {mixedSelection && (
            <div className="summary-card summary-card--warning">
              <strong>{t("bulk.typeLocked")}</strong>
              <p>{t("bulk.typeLockedHint")}</p>
            </div>
          )}

          <details className="property-section" open>
            <summary>{t("bulk.updates")}</summary>
            <div className="property-section__content">
              <div className="field-row">
                <label className="field">
                  <span>{t("bulk.type")}</span>
                  <select
                    className="field-control field-control--select"
                    value={draft.deviceType}
                    onChange={(event) => setDraft((current) => ({ ...current, deviceType: event.target.value }))}
                    disabled={mixedSelection}
                  >
                    <option value="">{t("bulk.keepCurrent")}</option>
                    {availableTypes.map((entry) => (
                      <option key={entry.key} value={entry.key}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>{t("bulk.status")}</span>
                  <select
                    className="field-control field-control--select"
                    value={draft.status}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        status: event.target.value as BulkNodeUpdateDraft["status"],
                      }))
                    }
                  >
                    <option value="">{t("bulk.keepCurrent")}</option>
                    <option value="active">{t("common.active")}</option>
                    <option value="inactive">{t("common.inactive")}</option>
                    <option value="warning">{t("common.warning")}</option>
                    <option value="unknown">{t("common.unknown")}</option>
                  </select>
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>{t("bulk.showLabel")}</span>
                  <select
                    className="field-control field-control--select"
                    value={draft.showLabelMode}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        showLabelMode: event.target.value as BulkNodeUpdateDraft["showLabelMode"],
                      }))
                    }
                  >
                    <option value="keep">{t("bulk.keepVisibility")}</option>
                    <option value="show">{t("bulk.showLabels")}</option>
                    <option value="hide">{t("bulk.hideLabels")}</option>
                  </select>
                </label>
              </div>

              <label className="field field--full">
                <div className="field__label-row">
                  <span>{t("bulk.location")}</span>
                  <label className="field__apply-toggle">
                    <input
                      type="checkbox"
                      checked={draft.applyLocation}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, applyLocation: event.target.checked }))
                      }
                    />
                    <span>{t("bulk.applyField")}</span>
                  </label>
                </div>
                <input
                  list="bulk-locations"
                  value={draft.location}
                  onChange={(event) => setDraft((current) => ({ ...current, location: event.target.value }))}
                  disabled={!draft.applyLocation}
                />
                <datalist id="bulk-locations">
                  {locationSuggestions.map((location) => (
                    <option key={location} value={location} />
                  ))}
                </datalist>
              </label>

              <label className="field field--full">
                <div className="field__label-row">
                  <span>{t("bulk.groupTag")}</span>
                  <label className="field__apply-toggle">
                    <input
                      type="checkbox"
                      checked={draft.applyGroupTag}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, applyGroupTag: event.target.checked }))
                      }
                    />
                    <span>{t("bulk.applyField")}</span>
                  </label>
                </div>
                <input
                  value={draft.groupTag}
                  onChange={(event) => setDraft((current) => ({ ...current, groupTag: event.target.value }))}
                  disabled={!draft.applyGroupTag}
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <div className="field__label-row">
                    <span>{t("bulk.baseColor")}</span>
                    <label className="field__apply-toggle">
                      <input
                        type="checkbox"
                        checked={draft.applyFillColor}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, applyFillColor: event.target.checked }))
                        }
                      />
                      <span>{t("bulk.applyField")}</span>
                    </label>
                  </div>
                  <input
                    type="color"
                    value={draft.fillColor}
                    onInput={(event) =>
                      setDraft((current) => ({ ...current, fillColor: event.currentTarget.value }))
                    }
                    disabled={!draft.applyFillColor}
                  />
                </label>

                <label className="field">
                  <div className="field__label-row">
                    <span>{t("bulk.accentColor")}</span>
                    <label className="field__apply-toggle">
                      <input
                        type="checkbox"
                        checked={draft.applyAccentColor}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, applyAccentColor: event.target.checked }))
                        }
                      />
                      <span>{t("bulk.applyField")}</span>
                    </label>
                  </div>
                  <input
                    type="color"
                    value={draft.accentColor}
                    onInput={(event) =>
                      setDraft((current) => ({ ...current, accentColor: event.currentTarget.value }))
                    }
                    disabled={!draft.applyAccentColor}
                  />
                </label>
              </div>
            </div>
          </details>
        </div>
      </div>

      <div className="properties__actions">
        <button
          type="button"
          className="primary button-with-icon"
          onClick={() => onApply(nodeIds, draft)}
        >
          <Check size={16} strokeWidth={2.1} />
          <span>{t("bulk.applyChanges")}</span>
        </button>
        <button
          type="button"
          className="danger button-with-icon"
          onClick={() => onDelete(nodeIds)}
        >
          <Trash2 size={16} strokeWidth={2.1} />
          <span>{t("bulk.removeSelected")}</span>
        </button>
      </div>
    </aside>
  );
}
