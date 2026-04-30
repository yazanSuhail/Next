import { useAudioPlayer } from "expo-audio";
import { useCallback, useEffect } from "react";
import { Alert } from "react-native";
import { DONE_SOUND_PRESET_MODULES } from "../config/doneSounds";
import i18n from "../i18n/i18n";
import { log } from "../services/logger";
import { normalizeAudioFileUri } from "../services/doneSoundAssets";
import type { DoneSoundChoice } from "../services/doneSoundPreferences";

export function useDoneSoundEngine(
  doneSoundChoice: DoneSoundChoice,
  previewTick: number,
) {
  const donePlayer = useAudioPlayer(DONE_SOUND_PRESET_MODULES.classic);

  useEffect(() => {
    const src =
      doneSoundChoice.kind === "preset"
        ? DONE_SOUND_PRESET_MODULES[doneSoundChoice.presetId]
        : { uri: normalizeAudioFileUri(doneSoundChoice.uri) };
    try {
      donePlayer.replace(src);
    } catch (e) {
      log("Done sound replace failed: " + String(e));
    }
  }, [doneSoundChoice, donePlayer]);

  useEffect(() => {
    if (previewTick === 0) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          await donePlayer.seekTo(0);
          if (!cancelled) donePlayer.play();
        } catch (e) {
          log("Done sound preview failed: " + String(e));
        }
      })();
    }, 520);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [previewTick, donePlayer]);

  const playDoneTone = useCallback(async () => {
    try {
      await donePlayer.seekTo(0);
      donePlayer.play();
    } catch (e) {
      log("Done sound play failed: " + String(e));
    }
  }, [donePlayer]);

  const previewTone = useCallback(() => {
    void (async () => {
      try {
        await donePlayer.seekTo(0);
        donePlayer.play();
      } catch {
        Alert.alert(
          i18n.t("alerts.previewSoundTitle"),
          i18n.t("alerts.previewSoundMessage"),
        );
      }
    })();
  }, [donePlayer]);

  return { donePlayer, playDoneTone, previewTone };
}
