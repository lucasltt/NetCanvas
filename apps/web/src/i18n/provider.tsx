import {
  createContext,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import {
  formatLocalizedDateTime,
  translate,
  type AppLocale,
  type TranslationParams,
} from "./messages";

interface I18nContextValue {
  locale: AppLocale;
  setLocale(next: AppLocale): void;
  t(key: string, params?: TranslationParams): string;
  formatDateTime(value?: string): string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

interface I18nProviderProps extends PropsWithChildren {
  initialLocale?: AppLocale;
}

export function I18nProvider({
  children,
  initialLocale = "pt-BR",
}: I18nProviderProps) {
  const [locale, setLocale] = useState<AppLocale>(initialLocale);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, params) => translate(locale, key, params),
      formatDateTime: (value) => formatLocalizedDateTime(locale, value),
    }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error("useI18n precisa ser usado dentro de I18nProvider.");
  }

  return context;
}
