import { Check, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  deviceCatalog,
  getBrandSuggestions,
  getModelSuggestions,
  locationSuggestions,
} from "../lib/deviceCatalog";
import type { CustomIconAsset, DiagramNode, DiagramNodeData } from "../types";

interface PropertiesPanelProps {
  selectedNode?: DiagramNode;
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
  customIcons,
  onPreview,
  onApply,
  onDelete,
}: PropertiesPanelProps) {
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
          <h2>Propriedades</h2>
          <p>Selecione um dispositivo ou grupo para editar os detalhes.</p>
        </div>
        <div className="properties__scroll">
          <div className="summary-card">
            <strong>Painel compacto</strong>
            <p>
              O painel agora fica estatico e organizado em secoes, enquanto a rolagem principal acontece so no menu esquerdo.
            </p>
          </div>
        </div>
      </aside>
    );
  }

  const isGroup = selectedNode.type === "groupNode";

  return (
    <aside className="properties">
      <div className="properties__header">
        <h2>{isGroup ? "Grupo / VLAN" : "Dispositivo"}</h2>
        <p>ID: {selectedNode.id}</p>
      </div>

      <div className="properties__scroll">
        <div className="properties__sections">
          <details className="property-section" open>
            <summary>Identificacao</summary>
            <div className="property-section__content">
              <label className="field field--full">
                <span>Nome</span>
                <input
                  value={draft.label}
                  onChange={(event) => setDraft({ ...draft, label: event.target.value })}
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <span>Tipo</span>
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
                  <span>Localizacao</span>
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
                  <span>Marca</span>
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
                  <span>Modelo</span>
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
            <summary>Rede e status</summary>
            <div className="property-section__content">
              <div className="field-row">
                <label className="field">
                  <span>IP</span>
                  <input
                    value={draft.ipAddress ?? ""}
                    onChange={(event) => setDraft({ ...draft, ipAddress: event.target.value })}
                  />
                </label>
                <label className="field">
                  <span>MAC</span>
                  <input
                    value={draft.macAddress ?? ""}
                    onChange={(event) => setDraft({ ...draft, macAddress: event.target.value })}
                  />
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>Status</span>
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
                    <option value="active">Ativo</option>
                    <option value="inactive">Inativo</option>
                    <option value="warning">Alerta</option>
                    <option value="unknown">Desconhecido</option>
                  </select>
                </label>
                <label className="field">
                  <span>Grupo / Tag</span>
                  <input
                    value={draft.groupTag ?? ""}
                    onChange={(event) => setDraft({ ...draft, groupTag: event.target.value })}
                  />
                </label>
              </div>

              <label className="field field--full">
                <span>Subnet / VLAN</span>
                <input
                  value={draft.subnet ?? ""}
                  onChange={(event) => setDraft({ ...draft, subnet: event.target.value })}
                />
              </label>
            </div>
          </details>

          <details className="property-section">
            <summary>Acesso e software</summary>
            <div className="property-section__content">
              <div className="field-row">
                <label className="field">
                  <span>Sistema / firmware</span>
                  <input
                    value={draft.operatingSystem ?? ""}
                    onChange={(event) => setDraft({ ...draft, operatingSystem: event.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Versao</span>
                  <input
                    value={draft.firmwareVersion ?? ""}
                    onChange={(event) => setDraft({ ...draft, firmwareVersion: event.target.value })}
                  />
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>Usuario</span>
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
                  <span>Senha</span>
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
            <summary>Visual</summary>
            <div className="property-section__content">
              <label className="field field--full">
                <span>Icone</span>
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
                      Padrao · {item.label}
                    </option>
                  ))}
                  {customIcons.map((icon) => (
                    <option key={`custom:${icon.id}`} value={`custom:${icon.id}`}>
                      Personalizado · {icon.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="field-row">
                <label className="field">
                  <span>Cor base</span>
                  <input
                    type="color"
                    value={draft.fillColor}
                    onInput={(event) =>
                      updateDraft({ ...draft, fillColor: event.currentTarget.value }, { preview: true })
                    }
                  />
                </label>
                <label className="field">
                  <span>Cor de destaque</span>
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
                <span>Exibir label no canvas</span>
              </label>
            </div>
          </details>

          <details className="property-section">
            <summary>Observacoes</summary>
            <div className="property-section__content">
              <label className="field field--full">
                <span>Notas</span>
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
          onClick={() => onApply(selectedNode.id, draft)}
        >
          <Check size={16} strokeWidth={2.1} />
          <span>Aplicar alteracoes</span>
        </button>
        <button
          type="button"
          className="danger button-with-icon"
          onClick={() => onDelete(selectedNode.id)}
        >
          <Trash2 size={16} strokeWidth={2.1} />
          <span>Remover do diagrama</span>
        </button>
      </div>
    </aside>
  );
}
