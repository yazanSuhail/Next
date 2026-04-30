import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "@next_done_sound_enabled";
const CHOICE_KEY = "@next_done_sound_choice";

export type DoneSoundPresetId = "classic" | "woo";

export type DoneSoundChoice =
  | { kind: "preset"; presetId: DoneSoundPresetId }
  | { kind: "custom"; uri: string };

export const DEFAULT_DONE_SOUND_CHOICE: DoneSoundChoice = {
  kind: "preset",
  presetId: "classic",
};

function parseChoice(raw: string | null): DoneSoundChoice {
  if (raw == null || raw === "") return DEFAULT_DONE_SOUND_CHOICE;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (
      o.kind === "preset" &&
      (o.presetId === "classic" || o.presetId === "woo")
    ) {
      return { kind: "preset", presetId: o.presetId };
    }
    if (o.kind === "custom" && typeof o.uri === "string" && o.uri.length > 0) {
      return { kind: "custom", uri: o.uri };
    }
  } catch {
    return DEFAULT_DONE_SOUND_CHOICE;
  }
  return DEFAULT_DONE_SOUND_CHOICE;
}

export async function loadDoneSoundChoice(): Promise<DoneSoundChoice> {
  try {
    const raw = await AsyncStorage.getItem(CHOICE_KEY);
    return parseChoice(raw);
  } catch {
    return DEFAULT_DONE_SOUND_CHOICE;
  }
}

export async function saveDoneSoundChoice(
  choice: DoneSoundChoice,
): Promise<void> {
  await AsyncStorage.setItem(CHOICE_KEY, JSON.stringify(choice));
}

export async function loadDoneSoundEnabled(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw === null) return true;
    return raw === "true";
  } catch {
    return true;
  }
}

export async function saveDoneSoundEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY, enabled ? "true" : "false");
}
