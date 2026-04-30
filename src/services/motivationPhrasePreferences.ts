import AsyncStorage from "@react-native-async-storage/async-storage";

const NAME_KEY = "@next_motivation_display_name";
const PHRASES_KEY = "@next_motivation_phrase_lines";
const SHOW_PHRASES_KEY = "@next_show_motivation_phrases";

export async function loadShowMotivationPhrases(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(SHOW_PHRASES_KEY);
    if (raw === null) return true;
    return raw === "true";
  } catch {
    return true;
  }
}

export async function saveShowMotivationPhrases(show: boolean): Promise<void> {
  await AsyncStorage.setItem(SHOW_PHRASES_KEY, show ? "true" : "false");
}

export async function loadMotivationDisplayName(): Promise<string> {
  try {
    const raw = await AsyncStorage.getItem(NAME_KEY);
    return raw ?? "";
  } catch {
    return "";
  }
}

export async function saveMotivationDisplayName(name: string): Promise<void> {
  await AsyncStorage.setItem(NAME_KEY, name);
}

export async function loadMotivationPhraseLines(): Promise<string[] | null> {
  try {
    const raw = await AsyncStorage.getItem(PHRASES_KEY);
    if (raw == null || raw === "") return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const lines = parsed
      .filter((x): x is string => typeof x === "string")
      .map((s) => s.trim())
      .filter(Boolean);
    return lines.length > 0 ? lines : null;
  } catch {
    return null;
  }
}

export async function saveMotivationPhraseLines(
  lines: string[] | null,
): Promise<void> {
  if (lines == null || lines.length === 0) {
    await AsyncStorage.removeItem(PHRASES_KEY);
    return;
  }
  await AsyncStorage.setItem(PHRASES_KEY, JSON.stringify(lines));
}
