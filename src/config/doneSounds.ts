import type { DoneSoundPresetId } from "../services/doneSoundPreferences";

export const DONE_SOUND_PRESET_MODULES: Record<DoneSoundPresetId, number> = {
  classic: require("../../assets/do-it/done-sound.mp3"),
  woo: require("../../assets/do-it/done-sound-woo.mp3"),
};
