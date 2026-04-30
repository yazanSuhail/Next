import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "@next_app_locale";

export const APP_LOCALES = ["en", "pt-BR"] as const;
export type AppLocale = (typeof APP_LOCALES)[number];

export async function loadAppLocale(): Promise<AppLocale | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw === "en" || raw === "pt-BR") return raw;
    return null;
  } catch {
    return null;
  }
}

export async function saveAppLocale(locale: AppLocale): Promise<void> {
  await AsyncStorage.setItem(KEY, locale);
}

export function normalizeDeviceLocaleTag(tag: string | undefined): AppLocale {
  if (!tag) return "en";
  const lower = tag.toLowerCase();
  if (lower.startsWith("pt")) return "pt-BR";
  return "en";
}
