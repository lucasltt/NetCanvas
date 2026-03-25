import clsx from "clsx";
import { Pencil, Plus, Save, Trash2, Undo2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n/provider";
import type { DeviceProfile } from "../types";
import type { DeviceCatalogEntry } from "../lib/deviceCatalog";

interface CatalogManagerPanelProps {
  profiles: DeviceCatalogEntry[];
  baseProfiles: DeviceCatalogEntry[];
  onUpsertProfile(profile: DeviceProfile): void;
  onDeleteProfile(key: string): void;
}

interface CatalogDraft {
  brands: string[];
  brandModels: Record<string, string[]>;
}

function normalizeToken(value: string) {
  return value.trim();
}

function dedupeCaseInsensitive(values: string[]) {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const value of values) {
    const next = normalizeToken(value);
    if (!next) {
      continue;
    }
    const key = next.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    normalized.push(next);
  }
  return normalized;
}

function findCaseInsensitive(values: string[], target: string) {
  const normalizedTarget = normalizeToken(target).toLowerCase();
  if (!normalizedTarget) {
    return undefined;
  }
  return values.find((value) => value.toLowerCase() === normalizedTarget);
}

function buildDraftFromProfile(profile: DeviceCatalogEntry): CatalogDraft {
  const brands = dedupeCaseInsensitive(profile.brandSuggestions);
  const fallbackModels = dedupeCaseInsensitive(profile.modelSuggestions);
  const brandModels: Record<string, string[]> = {};

  for (const brand of brands) {
    brandModels[brand] = [];
  }

  if (profile.brandModels && typeof profile.brandModels === "object") {
    for (const [rawBrand, rawModels] of Object.entries(profile.brandModels)) {
      const brandName = normalizeToken(rawBrand);
      if (!brandName) {
        continue;
      }

      const existingBrand = findCaseInsensitive(brands, brandName);
      const canonicalBrand = existingBrand ?? brandName;
      if (!existingBrand) {
        brands.push(canonicalBrand);
      }

      brandModels[canonicalBrand] = dedupeCaseInsensitive(Array.isArray(rawModels) ? rawModels : []);
    }
  }

  for (const brand of brands) {
    if (!brandModels[brand]) {
      brandModels[brand] = [...fallbackModels];
    }
  }

  return { brands, brandModels };
}

export function CatalogManagerPanel({
  profiles,
  baseProfiles,
  onUpsertProfile,
  onDeleteProfile,
}: CatalogManagerPanelProps) {
  const { t } = useI18n();
  const [selectedKey, setSelectedKey] = useState<string>(profiles[0]?.key ?? "computer");
  const [draft, setDraft] = useState<CatalogDraft>({ brands: [], brandModels: {} });
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [brandInput, setBrandInput] = useState("");
  const [modelInput, setModelInput] = useState("");

  const selectedProfile = useMemo(
    () => profiles.find((profile) => profile.key === selectedKey),
    [profiles, selectedKey],
  );
  const baseProfile = useMemo(
    () => baseProfiles.find((profile) => profile.key === selectedKey),
    [baseProfiles, selectedKey],
  );
  const activeModels = useMemo(
    () => (selectedBrand ? draft.brandModels[selectedBrand] ?? [] : []),
    [draft.brandModels, selectedBrand],
  );

  useEffect(() => {
    if (!selectedProfile && profiles[0]) {
      setSelectedKey(profiles[0].key);
    }
  }, [profiles, selectedProfile]);

  useEffect(() => {
    if (!selectedProfile) {
      return;
    }

    const nextDraft = buildDraftFromProfile(selectedProfile);
    const firstBrand = nextDraft.brands[0] ?? "";
    const firstModel = firstBrand ? nextDraft.brandModels[firstBrand]?.[0] ?? "" : "";
    setDraft(nextDraft);
    setSelectedBrand(firstBrand);
    setSelectedModel(firstModel);
    setBrandInput("");
    setModelInput("");
  }, [selectedProfile]);

  useEffect(() => {
    if (selectedBrand && draft.brands.includes(selectedBrand)) {
      return;
    }

    const fallbackBrand = draft.brands[0] ?? "";
    setSelectedBrand(fallbackBrand);
  }, [draft.brands, selectedBrand]);

  useEffect(() => {
    if (!selectedBrand) {
      setSelectedModel("");
      return;
    }

    if (activeModels.includes(selectedModel)) {
      return;
    }

    setSelectedModel(activeModels[0] ?? "");
  }, [activeModels, selectedBrand, selectedModel]);

  useEffect(() => {
    setBrandInput(selectedBrand);
  }, [selectedBrand]);

  useEffect(() => {
    setModelInput(selectedModel);
  }, [selectedModel]);

  function handleAddBrand() {
    const nextBrand = normalizeToken(brandInput);
    if (!nextBrand) {
      return;
    }

    const existing = findCaseInsensitive(draft.brands, nextBrand);
    if (existing) {
      setSelectedBrand(existing);
      setBrandInput(existing);
      return;
    }

    setDraft((current) => ({
      brands: [...current.brands, nextBrand],
      brandModels: {
        ...current.brandModels,
        [nextBrand]: [],
      },
    }));
    setSelectedBrand(nextBrand);
    setSelectedModel("");
    setBrandInput("");
  }

  function handleRenameBrand() {
    if (!selectedBrand) {
      return;
    }

    const nextBrand = normalizeToken(brandInput);
    if (!nextBrand) {
      return;
    }

    const conflict = draft.brands.find(
      (brand) => brand !== selectedBrand && brand.toLowerCase() === nextBrand.toLowerCase(),
    );
    if (conflict) {
      setSelectedBrand(conflict);
      setBrandInput(conflict);
      return;
    }

    setDraft((current) => {
      const nextBrands = current.brands.map((brand) => (brand === selectedBrand ? nextBrand : brand));
      const currentModels = current.brandModels[selectedBrand] ?? [];
      const nextBrandModels = { ...current.brandModels };
      delete nextBrandModels[selectedBrand];
      nextBrandModels[nextBrand] = currentModels;
      return {
        brands: nextBrands,
        brandModels: nextBrandModels,
      };
    });
    setSelectedBrand(nextBrand);
    setBrandInput(nextBrand);
  }

  function handleRemoveBrand() {
    if (!selectedBrand) {
      return;
    }

    let nextSelectedBrand = "";
    setDraft((current) => {
      const currentIndex = current.brands.findIndex((brand) => brand === selectedBrand);
      const nextBrands = current.brands.filter((brand) => brand !== selectedBrand);
      const nextBrandModels = { ...current.brandModels };
      delete nextBrandModels[selectedBrand];
      nextSelectedBrand = nextBrands[Math.max(0, currentIndex - 1)] ?? nextBrands[0] ?? "";
      return {
        brands: nextBrands,
        brandModels: nextBrandModels,
      };
    });

    setSelectedBrand(nextSelectedBrand);
    setSelectedModel("");
    setBrandInput("");
    setModelInput("");
  }

  function handleAddModel() {
    if (!selectedBrand) {
      return;
    }

    const nextModel = normalizeToken(modelInput);
    if (!nextModel) {
      return;
    }

    const existing = findCaseInsensitive(activeModels, nextModel);
    if (existing) {
      setSelectedModel(existing);
      setModelInput(existing);
      return;
    }

    setDraft((current) => ({
      ...current,
      brandModels: {
        ...current.brandModels,
        [selectedBrand]: [...(current.brandModels[selectedBrand] ?? []), nextModel],
      },
    }));
    setSelectedModel(nextModel);
    setModelInput("");
  }

  function handleRenameModel() {
    if (!selectedBrand || !selectedModel) {
      return;
    }

    const nextModel = normalizeToken(modelInput);
    if (!nextModel) {
      return;
    }

    const conflict = activeModels.find(
      (model) => model !== selectedModel && model.toLowerCase() === nextModel.toLowerCase(),
    );
    if (conflict) {
      setSelectedModel(conflict);
      setModelInput(conflict);
      return;
    }

    setDraft((current) => ({
      ...current,
      brandModels: {
        ...current.brandModels,
        [selectedBrand]: (current.brandModels[selectedBrand] ?? []).map((model) =>
          model === selectedModel ? nextModel : model,
        ),
      },
    }));
    setSelectedModel(nextModel);
    setModelInput(nextModel);
  }

  function handleRemoveModel() {
    if (!selectedBrand || !selectedModel) {
      return;
    }

    let nextSelectedModel = "";
    setDraft((current) => {
      const currentModels = current.brandModels[selectedBrand] ?? [];
      const modelIndex = currentModels.findIndex((model) => model === selectedModel);
      const nextModels = currentModels.filter((model) => model !== selectedModel);
      nextSelectedModel = nextModels[Math.max(0, modelIndex - 1)] ?? nextModels[0] ?? "";
      return {
        ...current,
        brandModels: {
          ...current.brandModels,
          [selectedBrand]: nextModels,
        },
      };
    });

    setSelectedModel(nextSelectedModel);
    setModelInput("");
  }

  function handleSave() {
    if (!selectedProfile) {
      return;
    }

    const orderedBrandModels = Object.fromEntries(
      draft.brands.map((brand) => [brand, dedupeCaseInsensitive(draft.brandModels[brand] ?? [])]),
    );
    const modelSuggestions = dedupeCaseInsensitive(
      draft.brands.flatMap((brand) => orderedBrandModels[brand] ?? []),
    );

    onUpsertProfile({
      ...selectedProfile,
      brandSuggestions: [...draft.brands],
      modelSuggestions,
      brandModels: orderedBrandModels,
    });
  }

  function handleReset() {
    if (!baseProfile) {
      return;
    }

    onDeleteProfile(baseProfile.key);
    const resetDraft = buildDraftFromProfile(baseProfile);
    const firstBrand = resetDraft.brands[0] ?? "";
    setDraft(resetDraft);
    setSelectedBrand(firstBrand);
    setSelectedModel(firstBrand ? resetDraft.brandModels[firstBrand]?.[0] ?? "" : "");
    setBrandInput("");
    setModelInput("");
  }

  return (
    <section className="sidebar__panel">
      <div className="sidebar__panel-head">
        <h2>{t("sidebar.catalog.title")}</h2>
        <p>{t("sidebar.catalog.subtitle")}</p>
      </div>

      <label className="field">
        <span>{t("sidebar.catalog.selectType")}</span>
        <select
          className="field-control field-control--select"
          value={selectedKey}
          onChange={(event) => setSelectedKey(event.target.value)}
        >
          {profiles.map((profile) => (
            <option key={profile.key} value={profile.key}>
              {profile.label}
            </option>
          ))}
        </select>
      </label>

      {selectedProfile && (
        <div className="summary-card">
          <strong>{selectedProfile.label}</strong>
          <p>{selectedProfile.description}</p>
        </div>
      )}

      <div className="catalog-manager__section">
        <div className="sidebar__section-head">
          <h3>{t("sidebar.catalog.brands")}</h3>
          <span>{draft.brands.length}</span>
        </div>
        <label className="field field--full catalog-manager__inline-field">
          <span>{t("sidebar.catalog.brandName")}</span>
          <input
            value={brandInput}
            placeholder={t("sidebar.catalog.brandPlaceholder")}
            onChange={(event) => setBrandInput(event.target.value)}
          />
        </label>
        <div className="catalog-manager__actions-row">
          <button
            type="button"
            className="button-with-icon sidebar__secondary-action catalog-manager__action-button"
            onClick={handleAddBrand}
          >
            <Plus size={14} strokeWidth={2.1} />
            <span>{t("sidebar.catalog.addBrand")}</span>
          </button>
          <button
            type="button"
            className="button-with-icon sidebar__secondary-action catalog-manager__action-button"
            onClick={handleRenameBrand}
            disabled={!selectedBrand}
          >
            <Pencil size={14} strokeWidth={2.1} />
            <span>{t("sidebar.catalog.renameBrand")}</span>
          </button>
          <button
            type="button"
            className="button-with-icon sidebar__secondary-action catalog-manager__action-button danger"
            onClick={handleRemoveBrand}
            disabled={!selectedBrand}
          >
            <Trash2 size={14} strokeWidth={2.1} />
            <span>{t("sidebar.catalog.removeBrand")}</span>
          </button>
        </div>
        <div className="catalog-manager__list">
          {draft.brands.length === 0 && <p className="empty-state">{t("sidebar.catalog.noBrands")}</p>}
          {draft.brands.map((brand) => (
            <button
              key={`brand-${brand}`}
              type="button"
              className={clsx("catalog-manager__item", {
                "is-active": brand === selectedBrand,
              })}
              onClick={() => {
                setSelectedBrand(brand);
                setBrandInput(brand);
                const firstModel = draft.brandModels[brand]?.[0] ?? "";
                setSelectedModel(firstModel);
                setModelInput(firstModel);
              }}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      <div className="catalog-manager__section">
        <div className="sidebar__section-head">
          <h3>{t("sidebar.catalog.models")}</h3>
          <span>{activeModels.length}</span>
        </div>
        <p className="catalog-manager__hint">
          {selectedBrand
            ? t("sidebar.catalog.modelsForBrand", { brand: selectedBrand })
            : t("sidebar.catalog.selectBrandHint")}
        </p>
        <label className="field field--full catalog-manager__inline-field">
          <span>{t("sidebar.catalog.modelName")}</span>
          <input
            value={modelInput}
            placeholder={t("sidebar.catalog.modelPlaceholder")}
            onChange={(event) => setModelInput(event.target.value)}
            disabled={!selectedBrand}
          />
        </label>
        <div className="catalog-manager__actions-row">
          <button
            type="button"
            className="button-with-icon sidebar__secondary-action catalog-manager__action-button"
            onClick={handleAddModel}
            disabled={!selectedBrand}
          >
            <Plus size={14} strokeWidth={2.1} />
            <span>{t("sidebar.catalog.addModel")}</span>
          </button>
          <button
            type="button"
            className="button-with-icon sidebar__secondary-action catalog-manager__action-button"
            onClick={handleRenameModel}
            disabled={!selectedBrand || !selectedModel}
          >
            <Pencil size={14} strokeWidth={2.1} />
            <span>{t("sidebar.catalog.renameModel")}</span>
          </button>
          <button
            type="button"
            className="button-with-icon sidebar__secondary-action catalog-manager__action-button danger"
            onClick={handleRemoveModel}
            disabled={!selectedBrand || !selectedModel}
          >
            <Trash2 size={14} strokeWidth={2.1} />
            <span>{t("sidebar.catalog.removeModel")}</span>
          </button>
        </div>
        <div className="catalog-manager__list">
          {!selectedBrand && <p className="empty-state">{t("sidebar.catalog.selectBrandHint")}</p>}
          {selectedBrand && activeModels.length === 0 && (
            <p className="empty-state">{t("sidebar.catalog.noModels")}</p>
          )}
          {selectedBrand &&
            activeModels.map((model) => (
              <button
                key={`model-${selectedBrand}-${model}`}
                type="button"
                className={clsx("catalog-manager__item", {
                  "is-active": model === selectedModel,
                })}
                onClick={() => {
                  setSelectedModel(model);
                  setModelInput(model);
                }}
              >
                {model}
              </button>
            ))}
        </div>
      </div>

      <div className="properties__actions catalog-manager__footer">
        <button type="button" className="primary button-with-icon" onClick={handleSave}>
          <Save size={16} strokeWidth={2.1} />
          <span>{t("sidebar.catalog.saveSuggestions")}</span>
        </button>
        <button type="button" className="button-with-icon" onClick={handleReset}>
          <Undo2 size={16} strokeWidth={2.1} />
          <span>{t("sidebar.catalog.restoreDefaultSuggestions")}</span>
        </button>
      </div>
    </section>
  );
}
