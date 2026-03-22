import clsx from "clsx";
import { Check, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n/provider";
import {
  deviceCatalog,
  getBrandSuggestions,
  getModelSuggestions,
  locationSuggestions,
} from "../lib/deviceCatalog";
import {
  type ValidationIssue,
  validateIpAddress,
  validateMac,
  validateSubnetOrVlan,
} from "../lib/networkValidation";
import type { CustomIconAsset, DiagramNode, DiagramNodeData } from "../types";

interface PropertiesPanelProps {
  selectedNode?: DiagramNode;
  allNodes: DiagramNode[];
  customIcons: CustomIconAsset[];
  onPreview(nodeId: string, data: DiagramNodeData): void;
  onApply(nodeId: string, data: DiagramNodeData): void;
  onDelete(nodeId: string): void;
}

const emptyData: DiagramNodeData = {
  label: "",
  deviceType: "computer",
  brand: "Dell",
  model: "OptiPlex 7010",
  location: "",
  status: "unknown",
  fillColor: "#1e2434",
  accentColor: "#60a5fa",
  icon: { kind: "preset", value: "computer" },
  showLabel: true,
};

export function PropertiesPanel({
  selectedNode,
  allNodes,
  customIcons,
  onPreview,
  onApply,
  onDelete,
}: PropertiesPanelProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<DiagramNodeData>(emptyData);

  useEffect(() => {
    setDraft(selectedNode?.data ?? emptyData);
  }, [selectedNode]);

  const brandSuggestions = useMemo(() => getBrandSuggestions(draft.deviceType), [draft.deviceType]);
  const modelSuggestions = useMemo(() => getModelSuggestions(draft.deviceType), [draft.deviceType]);
  const listPrefix = selectedNode?.id ?? "device";
  const availableTypes = useMemo(
    () =>
      deviceCatalog.filter((item) =>
        selectedNode?.type === "groupNode" ? item.nodeType === "groupNode" : item.nodeType !== "groupNode",
      ),
    [selectedNode?.type],
  );
  const ipIssues = useMemo(
    () => (selectedNode ? validateIpAddress(draft.ipAddress, allNodes, selectedNode.id) : []),
    [allNodes, draft.ipAddress, selectedNode],
  );
  const macIssues = useMemo(
    () => (selectedNode ? validateMac(draft.macAddress, allNodes, selectedNode.id) : []),
    [allNodes, draft.macAddress, selectedNode],
  );
  const subnetIssues = useMemo(
    () => validateSubnetOrVlan(draft.subnet),
    [draft.subnet],
  );
  const blockingIssues = useMemo(
    () => [...ipIssues, ...macIssues, ...subnetIssues].filter((issue) => issue.tone === "error"),
    [ipIssues, macIssues, subnetIssues],
  );
  const firstBlockingIssue = blockingIssues[0];
  const firstBlockingIssueText = firstBlockingIssue ? t(firstBlockingIssue.key, firstBlockingIssue.params) : "";

  function getFieldState(issues: ValidationIssue[]) {
    if (issues.some((issue) => issue.tone === "error")) {
      return "is-invalid";
    }

    if (issues.some((issue) => issue.tone === "warning")) {
      return "is-warning";
    }

    return undefined;
  }

  function renderFieldIssue(issues: ValidationIssue[]) {
    const issue = issues[0];
    if (!issue) {
      return null;
    }

    return (
      <small className={`field__hint field__hint--${issue.tone}`}>
        {t(issue.key, issue.params)}
      </small>
    );
  }

  function updateDraft(next: DiagramNodeData, options?: { preview?: boolean }) {
    setDraft(next);
    if (options?.preview && selectedNode) {
      onPreview(selectedNode.id, next);
    }
  }

  function applyTypePreset(nextType: string) {
    const entry = deviceCatalog.find((item) => item.key === nextType);
    if (!entry) {
      return;
    }

    updateDraft(
      {
        ...draft,
        deviceType: nextType,
        brand: entry.brandSuggestions[0] ?? draft.brand,
        model: entry.modelSuggestions[0] ?? draft.model,
        fillColor: entry.fillColor,
        accentColor: entry.accentColor,
        icon: { kind: "preset", value: entry.icon },
      },
      { preview: true },
    );
  }

  if (!selectedNode) {
    return (
      <aside className="properties">
        <div className="properties__header">
          <h2>{t("properties.title")}</h2>
          <p>{t("properties.subtitle")}</p>
        </div>
        <div className="properties__scroll">
          <div className="summary-card">
            <strong>{t("properties.emptyTitle")}</strong>
            <p>{t("properties.emptyDescription")}</p>
          </div>
        </div>
      </aside>
    );
  }

  const isGroup = selectedNode.type === "groupNode";

  return (
    <aside className="properties">
      <div className="properties__header">
        <h2>{isGroup ? t("properties.group") : t("properties.device")}</h2>
        <p>{t("properties.nodeId", { id: selectedNode.id })}</p>
      </div>

      <div className="properties__scroll">
        <div className="properties__sections">
          <details className="property-section" open>
            <summary>{t("properties.identification")}</summary>
            <div className="property-section__content">
              <label className="field field--full">
                <span>{t("properties.name")}</span>
                <input
                  value={draft.label}
                  onChange={(event) => setDraft({ ...draft, label: event.target.value })}
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <span>{t("properties.type")}</span>
                  <select
                    className="field-control field-control--select"
                    value={draft.deviceType}
                    onChange={(event) => applyTypePreset(event.target.value)}
                  >
                    {availableTypes.map((item) => (
                      <option key={item.key} value={item.key}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>{t("properties.location")}</span>
                  <input
                    list={`${listPrefix}-locations`}
                    value={draft.location ?? ""}
                    onChange={(event) => setDraft({ ...draft, location: event.target.value })}
                  />
                  <datalist id={`${listPrefix}-locations`}>
                    {locationSuggestions.map((location) => (
                      <option key={location} value={location} />
                    ))}
                  </datalist>
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>{t("properties.brand")}</span>
                  <input
                    list={`${listPrefix}-brands`}
                    value={draft.brand ?? ""}
                    onChange={(event) => setDraft({ ...draft, brand: event.target.value })}
                  />
                  <datalist id={`${listPrefix}-brands`}>
                    {brandSuggestions.map((brand) => (
                      <option key={brand} value={brand} />
                    ))}
                  </datalist>
                </label>
                <label className="field">
                  <span>{t("properties.model")}</span>
                  <input
                    list={`${listPrefix}-models`}
                    value={draft.model ?? ""}
                    onChange={(event) => setDraft({ ...draft, model: event.target.value })}
                  />
                  <datalist id={`${listPrefix}-models`}>
                    {modelSuggestions.map((model) => (
                      <option key={model} value={model} />
                    ))}
                  </datalist>
                </label>
              </div>
            </div>
          </details>

          <details className="property-section" open>
            <summary>{t("properties.networkStatus")}</summary>
            <div className="property-section__content">
              {blockingIssues.length > 0 && (
                <div className="summary-card summary-card--warning">
                  <strong>{t("properties.validationTitle")}</strong>
                  <p>{firstBlockingIssueText}</p>
                </div>
              )}

              <div className="field-row">
                <label className={clsx("field", getFieldState(ipIssues))}>
                  <span>{t("properties.ip")}</span>
                  <input
                    value={draft.ipAddress ?? ""}
                    onChange={(event) => setDraft({ ...draft, ipAddress: event.target.value })}
                  />
                  {renderFieldIssue(ipIssues)}
                </label>
                <label className={clsx("field", getFieldState(macIssues))}>
                  <span>{t("properties.mac")}</span>
                  <input
                    value={draft.macAddress ?? ""}
                    onChange={(event) => setDraft({ ...draft, macAddress: event.target.value })}
                  />
                  {renderFieldIssue(macIssues)}
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>{t("properties.status")}</span>
                  <select
                    className="field-control field-control--select"
                    value={draft.status}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        status: event.target.value as DiagramNodeData["status"],
                      })
                    }
                  >
                    <option value="active">{t("common.active")}</option>
                    <option value="inactive">{t("common.inactive")}</option>
                    <option value="warning">{t("common.warning")}</option>
                    <option value="unknown">{t("common.unknown")}</option>
                  </select>
                </label>
                <label className="field">
                  <span>{t("properties.groupTag")}</span>
                  <input
                    value={draft.groupTag ?? ""}
                    onChange={(event) => setDraft({ ...draft, groupTag: event.target.value })}
                  />
                </label>
              </div>

              <label className={clsx("field field--full", getFieldState(subnetIssues))}>
                <span>{t("properties.subnet")}</span>
                <input
                  value={draft.subnet ?? ""}
                  onChange={(event) => setDraft({ ...draft, subnet: event.target.value })}
                />
                {renderFieldIssue(subnetIssues)}
              </label>
            </div>
          </details>

          <details className="property-section">
            <summary>{t("properties.accessSoftware")}</summary>
            <div className="property-section__content">
              <div className="field-row">
                <label className="field">
                  <span>{t("properties.systemFirmware")}</span>
                  <input
                    value={draft.operatingSystem ?? ""}
                    onChange={(event) => setDraft({ ...draft, operatingSystem: event.target.value })}
                  />
                </label>
                <label className="field">
                  <span>{t("properties.version")}</span>
                  <input
                    value={draft.firmwareVersion ?? ""}
                    onChange={(event) => setDraft({ ...draft, firmwareVersion: event.target.value })}
                  />
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>{t("properties.username")}</span>
                  <input
                    value={draft.credentials?.username ?? ""}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        credentials: {
                          ...draft.credentials,
                          username: event.target.value,
                        },
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>{t("properties.password")}</span>
                  <input
                    type="password"
                    value={draft.credentials?.password ?? ""}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        credentials: {
                          ...draft.credentials,
                          password: event.target.value,
                        },
                      })
                    }
                  />
                </label>
              </div>
            </div>
          </details>

          <details className="property-section">
            <summary>{t("properties.visual")}</summary>
            <div className="property-section__content">
              <label className="field field--full">
                <span>{t("properties.icon")}</span>
                <select
                  className="field-control field-control--select"
                  value={`${draft.icon.kind}:${draft.icon.value}`}
                  onChange={(event) => {
                    const [kind, value] = event.target.value.split(":");
                    if (kind === "custom") {
                      const icon = customIcons.find((item) => item.id === value);
                      if (!icon) return;
                      updateDraft(
                        {
                          ...draft,
                          icon: {
                            kind: "custom",
                            value: icon.id,
                            dataUrl: icon.dataUrl,
                            mimeType: icon.mimeType,
                          },
                        },
                        { preview: true },
                      );
                      return;
                    }

                    updateDraft(
                      {
                        ...draft,
                        icon: { kind: "preset", value },
                      },
                      { preview: true },
                    );
                  }}
                >
                  {deviceCatalog.map((item) => (
                    <option key={`preset:${item.icon}`} value={`preset:${item.icon}`}>
                      {t("properties.defaultIcon", { name: item.label })}
                    </option>
                  ))}
                  {customIcons.map((icon) => (
                    <option key={`custom:${icon.id}`} value={`custom:${icon.id}`}>
                      {t("properties.customIcon", { name: icon.name })}
                    </option>
                  ))}
                </select>
              </label>

              <div className="field-row">
                <label className="field">
                  <span>{t("properties.baseColor")}</span>
                  <input
                    type="color"
                    value={draft.fillColor}
                    onInput={(event) =>
                      updateDraft({ ...draft, fillColor: event.currentTarget.value }, { preview: true })
                    }
                  />
                </label>
                <label className="field">
                  <span>{t("properties.accentColor")}</span>
                  <input
                    type="color"
                    value={draft.accentColor}
                    onInput={(event) =>
                      updateDraft({ ...draft, accentColor: event.currentTarget.value }, { preview: true })
                    }
                  />
                </label>
              </div>

              <label className="toggle">
                <input
                  type="checkbox"
                  checked={draft.showLabel}
                  onChange={(event) =>
                    updateDraft({ ...draft, showLabel: event.target.checked }, { preview: true })
                  }
                />
                <span>{t("properties.showLabel")}</span>
              </label>
            </div>
          </details>

          <details className="property-section">
            <summary>{t("properties.notesSection")}</summary>
            <div className="property-section__content">
              <label className="field field--full">
                <span>{t("properties.notes")}</span>
                <textarea
                  rows={4}
                  value={draft.notes ?? ""}
                  onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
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
          disabled={blockingIssues.length > 0}
          title={blockingIssues.length > 0 ? t("validation.applyBlocked") : t("properties.applyChanges")}
          onClick={() => onApply(selectedNode.id, draft)}
        >
          <Check size={16} strokeWidth={2.1} />
          <span>{t("properties.applyChanges")}</span>
        </button>
        <button
          type="button"
          className="danger button-with-icon"
          onClick={() => onDelete(selectedNode.id)}
        >
          <Trash2 size={16} strokeWidth={2.1} />
          <span>{t("properties.removeFromDiagram")}</span>
        </button>
      </div>
    </aside>
  );
}
