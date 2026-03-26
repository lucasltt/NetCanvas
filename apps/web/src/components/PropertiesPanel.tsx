import clsx from "clsx";
import { Check, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n/provider";
import {
  getDefaultBrandAndModel,
  getModelsForBrand,
  locationSuggestions,
  type DeviceCatalogEntry,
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
  deviceCatalog: DeviceCatalogEntry[];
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
  inputPorts: 1,
  outputPorts: 1,
};

export function PropertiesPanel({
  selectedNode,
  deviceCatalog,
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

  const selectedTypeProfile = useMemo(
    () => deviceCatalog.find((item) => item.key === draft.deviceType),
    [deviceCatalog, draft.deviceType],
  );
  const brandSuggestions = selectedTypeProfile?.brandSuggestions ?? [];
  const modelSuggestions = useMemo(
    () => (selectedTypeProfile ? getModelsForBrand(selectedTypeProfile, draft.brand) : []),
    [draft.brand, selectedTypeProfile],
  );
  const brandOptions = useMemo(() => {
    const current = (draft.brand ?? "").trim();
    if (!current) {
      return brandSuggestions;
    }

    const hasCurrent = brandSuggestions.some((brand) => brand.toLowerCase() === current.toLowerCase());
    return hasCurrent ? brandSuggestions : [current, ...brandSuggestions];
  }, [brandSuggestions, draft.brand]);
  const modelOptions = useMemo(() => {
    const current = (draft.model ?? "").trim();
    if (!current) {
      return modelSuggestions;
    }

    const hasCurrent = modelSuggestions.some((model) => model.toLowerCase() === current.toLowerCase());
    return hasCurrent ? modelSuggestions : [current, ...modelSuggestions];
  }, [draft.model, modelSuggestions]);
  const listPrefix = selectedNode?.id ?? "device";
  const availableTypes = useMemo(
    () =>
      deviceCatalog.filter((item) =>
        selectedNode?.type === "groupNode" ? item.nodeType === "groupNode" : item.nodeType !== "groupNode",
      ),
    [deviceCatalog, selectedNode?.type],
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

  useEffect(() => {
    if (!selectedNode || selectedNode.type === "groupNode" || !selectedTypeProfile) {
      return;
    }

    setDraft((current) => {
      const currentBrand = current.brand ?? "";
      const currentModel = current.model ?? "";
      const nextBrand = currentBrand.trim() ? currentBrand : (brandSuggestions[0] ?? "");
      const availableModels = getModelsForBrand(selectedTypeProfile, nextBrand);
      const nextModel = currentModel.trim() ? currentModel : (availableModels[0] ?? "");

      if (nextBrand === currentBrand && nextModel === currentModel) {
        return current;
      }

      const next = {
        ...current,
        brand: nextBrand,
        model: nextModel,
      };
      onPreview(selectedNode.id, next);
      return next;
    });
  }, [brandSuggestions, onPreview, selectedNode, selectedTypeProfile]);

  function applyTypePreset(nextType: string) {
    const entry = deviceCatalog.find((item) => item.key === nextType);
    if (!entry) {
      return;
    }
    const defaults = getDefaultBrandAndModel(entry);

    updateDraft(
      {
        ...draft,
        deviceType: nextType,
        brand: defaults.brand || draft.brand,
        model: defaults.model || draft.model,
        fillColor: entry.fillColor,
        accentColor: entry.accentColor,
        icon: { kind: "preset", value: entry.icon },
        inputPorts: entry.nodeType === "groupNode" ? 0 : entry.inputPorts ?? draft.inputPorts ?? 1,
        outputPorts: entry.nodeType === "groupNode" ? 0 : entry.outputPorts ?? draft.outputPorts ?? 1,
        connectsViaWifi: nextType === "wifi" ? false : draft.connectsViaWifi ?? false,
        actsAsAccessPoint: nextType === "wifi" ? true : draft.actsAsAccessPoint ?? false,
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
                  onChange={(event) =>
                    updateDraft({ ...draft, label: event.target.value }, { preview: true })
                  }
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
                    onChange={(event) =>
                      updateDraft({ ...draft, location: event.target.value }, { preview: true })
                    }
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
                  <select
                    className="field-control field-control--select"
                    value={draft.brand ?? ""}
                    onChange={(event) => {
                      const nextBrand = event.target.value;
                      const nextModels = selectedTypeProfile ? getModelsForBrand(selectedTypeProfile, nextBrand) : [];
                      updateDraft(
                        {
                          ...draft,
                          brand: nextBrand,
                          model: nextModels.some((model) => model.toLowerCase() === (draft.model ?? "").toLowerCase())
                            ? draft.model
                            : (nextModels[0] ?? ""),
                        },
                        { preview: true },
                      );
                    }}
                    disabled={brandOptions.length === 0}
                  >
                    {brandOptions.length === 0 ? (
                      <option value="">{t("properties.noBrandSuggestions")}</option>
                    ) : (
                      brandOptions.map((brand) => (
                        <option key={`brand-option-${brand}`} value={brand}>
                          {brand}
                        </option>
                      ))
                    )}
                  </select>
                </label>
                <label className="field">
                  <span>{t("properties.model")}</span>
                  <select
                    className="field-control field-control--select"
                    value={draft.model ?? ""}
                    onChange={(event) =>
                      updateDraft({ ...draft, model: event.target.value }, { preview: true })
                    }
                    disabled={modelOptions.length === 0}
                  >
                    {modelOptions.length === 0 ? (
                      <option value="">{t("properties.noModelSuggestions")}</option>
                    ) : (
                      modelOptions.map((model) => (
                        <option key={`model-option-${model}`} value={model}>
                          {model}
                        </option>
                      ))
                    )}
                  </select>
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
                    onChange={(event) =>
                      updateDraft({ ...draft, ipAddress: event.target.value }, { preview: true })
                    }
                  />
                  {renderFieldIssue(ipIssues)}
                </label>
                <label className={clsx("field", getFieldState(macIssues))}>
                  <span>{t("properties.mac")}</span>
                  <input
                    value={draft.macAddress ?? ""}
                    onChange={(event) =>
                      updateDraft({ ...draft, macAddress: event.target.value }, { preview: true })
                    }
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
                      updateDraft(
                        {
                          ...draft,
                          status: event.target.value as DiagramNodeData["status"],
                        },
                        { preview: true },
                      )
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
                    onChange={(event) =>
                      updateDraft({ ...draft, groupTag: event.target.value }, { preview: true })
                    }
                  />
                </label>
              </div>

              <label className={clsx("field field--full", getFieldState(subnetIssues))}>
                <span>{t("properties.subnet")}</span>
                <input
                  value={draft.subnet ?? ""}
                  onChange={(event) =>
                    updateDraft({ ...draft, subnet: event.target.value }, { preview: true })
                  }
                />
                {renderFieldIssue(subnetIssues)}
              </label>

              {!isGroup && (
                <div className="field-row">
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={draft.connectsViaWifi ?? false}
                      onChange={(event) =>
                        updateDraft({ ...draft, connectsViaWifi: event.target.checked }, { preview: true })
                      }
                    />
                    <span>{t("properties.connectsViaWifi")}</span>
                  </label>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={draft.actsAsAccessPoint ?? false}
                      onChange={(event) =>
                        updateDraft({ ...draft, actsAsAccessPoint: event.target.checked }, { preview: true })
                      }
                    />
                    <span>{t("properties.actsAsAccessPoint")}</span>
                  </label>
                </div>
              )}

              {!isGroup && (
                <div className="field-row">
                  <label className="field">
                    <span>{t("properties.inputPorts")}</span>
                    <input
                      type="number"
                      min={0}
                      max={64}
                      value={draft.inputPorts ?? 1}
                      onChange={(event) =>
                        updateDraft(
                          { ...draft, inputPorts: Math.max(0, Number(event.target.value) || 0) },
                          { preview: true },
                        )
                      }
                    />
                  </label>
                  <label className="field">
                    <span>{t("properties.outputPorts")}</span>
                    <input
                      type="number"
                      min={0}
                      max={64}
                      value={draft.outputPorts ?? 1}
                      onChange={(event) =>
                        updateDraft(
                          { ...draft, outputPorts: Math.max(0, Number(event.target.value) || 0) },
                          { preview: true },
                        )
                      }
                    />
                  </label>
                </div>
              )}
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
                    onChange={(event) =>
                      updateDraft({ ...draft, operatingSystem: event.target.value }, { preview: true })
                    }
                  />
                </label>
                <label className="field">
                  <span>{t("properties.version")}</span>
                  <input
                    value={draft.firmwareVersion ?? ""}
                    onChange={(event) =>
                      updateDraft({ ...draft, firmwareVersion: event.target.value }, { preview: true })
                    }
                  />
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>{t("properties.username")}</span>
                  <input
                    value={draft.credentials?.username ?? ""}
                    onChange={(event) =>
                      updateDraft(
                        {
                          ...draft,
                          credentials: {
                            ...draft.credentials,
                            username: event.target.value,
                          },
                        },
                        { preview: true },
                      )
                    }
                  />
                </label>
                <label className="field">
                  <span>{t("properties.password")}</span>
                  <input
                    type="password"
                    value={draft.credentials?.password ?? ""}
                    onChange={(event) =>
                      updateDraft(
                        {
                          ...draft,
                          credentials: {
                            ...draft.credentials,
                            password: event.target.value,
                          },
                        },
                        { preview: true },
                      )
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
                    <option key={`preset:${item.key}`} value={`preset:${item.icon}`}>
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
                  onChange={(event) =>
                    updateDraft({ ...draft, notes: event.target.value }, { preview: true })
                  }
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
