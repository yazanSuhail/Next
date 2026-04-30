import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "@next_show_motivation_images";
const SOURCE_KEY = "@next_banner_image_source";
const CUSTOM_PATHS_KEY = "@next_custom_banner_paths";

export type BannerImageSourceKind = "default" | "custom";

export async function loadShowMotivationImages(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw === null) return true;
    return raw === "true";
  } catch {
    return true;
  }
}

export async function saveShowMotivationImages(show: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY, show ? "true" : "false");
}

export async function loadBannerImageSource(): Promise<BannerImageSourceKind> {
  try {
    const raw = await AsyncStorage.getItem(SOURCE_KEY);
    if (raw === "custom" || raw === "default") return raw;
    return "default";
  } catch {
    return "default";
  }
}

export async function saveBannerImageSource(
  source: BannerImageSourceKind,
): Promise<void> {
  await AsyncStorage.setItem(SOURCE_KEY, source);
}

export async function loadCustomBannerPaths(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_PATHS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string");
  } catch {
    return [];
  }
}

export async function saveCustomBannerPaths(paths: string[]): Promise<void> {
  await AsyncStorage.setItem(CUSTOM_PATHS_KEY, JSON.stringify(paths));
}
