import { getInfoAsync } from "expo-file-system/legacy";
import { Platform } from "react-native";
import {
  loadBannerImageSource,
  loadCustomBannerPaths,
  loadShowMotivationImages,
  saveCustomBannerPaths,
  type BannerImageSourceKind,
} from "./bannerPreferences";
import {
  DEFAULT_DONE_SOUND_CHOICE,
  loadDoneSoundChoice,
  loadDoneSoundEnabled,
  saveDoneSoundChoice,
  type DoneSoundChoice,
} from "./doneSoundPreferences";
import {
  loadMotivationDisplayName,
  loadMotivationPhraseLines,
  loadShowMotivationPhrases,
} from "./motivationPhrasePreferences";
import { pruneStoredBannerPaths } from "./motivationBannerAssets";

export type PersistedAppSnapshot = {
  showMotivationImages: boolean;
  showMotivationPhrases: boolean;
  bannerImageSource: BannerImageSourceKind;
  customBannerUris: string[];
  motivationDisplayName: string;
  motivationCustomPhrases: string[] | null;
  doneSoundEnabled: boolean;
  doneSoundChoice: DoneSoundChoice;
};

export async function loadPersistedAppState(): Promise<PersistedAppSnapshot> {
  const show = await loadShowMotivationImages();
  const source = await loadBannerImageSource();
  const rawPaths = await loadCustomBannerPaths();
  let paths = rawPaths;
  if (Platform.OS !== "web") {
    paths = await pruneStoredBannerPaths(rawPaths);
    if (paths.length !== rawPaths.length) await saveCustomBannerPaths(paths);
  }
  const [motName, motLines, showPhrases, doneSound, loadedChoice] =
    await Promise.all([
      loadMotivationDisplayName(),
      loadMotivationPhraseLines(),
      loadShowMotivationPhrases(),
      loadDoneSoundEnabled(),
      loadDoneSoundChoice(),
    ]);

  let doneSoundChoice: DoneSoundChoice;
  if (loadedChoice.kind === "custom") {
    const uri = loadedChoice.uri;
    if (uri.startsWith("data:")) {
      doneSoundChoice = loadedChoice;
    } else if (Platform.OS === "web") {
      await saveDoneSoundChoice(DEFAULT_DONE_SOUND_CHOICE);
      doneSoundChoice = DEFAULT_DONE_SOUND_CHOICE;
    } else {
      try {
        const info = await getInfoAsync(uri);
        if (!info.exists) {
          await saveDoneSoundChoice(DEFAULT_DONE_SOUND_CHOICE);
          doneSoundChoice = DEFAULT_DONE_SOUND_CHOICE;
        } else {
          doneSoundChoice = loadedChoice;
        }
      } catch {
        await saveDoneSoundChoice(DEFAULT_DONE_SOUND_CHOICE);
        doneSoundChoice = DEFAULT_DONE_SOUND_CHOICE;
      }
    }
  } else {
    doneSoundChoice = loadedChoice;
  }

  return {
    showMotivationImages: show,
    showMotivationPhrases: showPhrases,
    bannerImageSource: source,
    customBannerUris: paths,
    motivationDisplayName: motName,
    motivationCustomPhrases: motLines,
    doneSoundEnabled: doneSound,
    doneSoundChoice,
  };
}
