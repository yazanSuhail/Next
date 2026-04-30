import * as Localization from "expo-localization";
import { setAudioModeAsync } from "expo-audio";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ImageSourcePropType, ViewStyle } from "react-native";
import {
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { AboutModal } from "./src/components/AboutModal";
import { SettingsModal } from "./src/components/SettingsModal";
import { getBannerImages } from "./src/config/bannerImages";
import {
  buildMotivationPhrases,
  getMotivationPhraseTemplates,
} from "./src/config/motivationPhrases";
import { useDoneSoundEngine } from "./src/hooks/useDoneSoundEngine";
import { log } from "./src/services/logger";
import i18n from "./src/i18n/i18n";
import { loadPersistedAppState } from "./src/services/loadPersistedAppState";
import {
  loadAppLocale,
  normalizeDeviceLocaleTag,
  saveAppLocale,
  type AppLocale,
} from "./src/services/localePreferences";
import {
  requestAllPermissions,
  setupNotifications,
} from "./src/services/permissions";
import { resyncAllTaskReminders } from "./src/services/taskReminders";
import {
  addTask,
  completeTask,
  getAllTasks,
  getCompletedTasks,
  getNextTask,
  snoozeTask,
} from "./src/services/tasks";
import { updateWidget, widgetChromeFromT } from "./src/services/widgetBridge";
import {
  saveBannerImageSource,
  saveCustomBannerPaths,
  saveShowMotivationImages,
  type BannerImageSourceKind,
} from "./src/services/bannerPreferences";
import {
  deleteImportedDoneSound,
  isImportedDoneSoundUri,
  pickAndImportDoneSound,
  type PickDoneSoundResult,
} from "./src/services/doneSoundAssets";
import {
  DEFAULT_DONE_SOUND_CHOICE,
  saveDoneSoundChoice,
  saveDoneSoundEnabled,
  type DoneSoundChoice,
  type DoneSoundPresetId,
} from "./src/services/doneSoundPreferences";
import {
  saveMotivationDisplayName,
  saveMotivationPhraseLines,
  saveShowMotivationPhrases,
} from "./src/services/motivationPhrasePreferences";
import {
  deleteMotivationBannerFile,
  pickAndImportMotivationImages,
} from "./src/services/motivationBannerAssets";
import { Task, isUrgent } from "./src/shared/types";
import { useAppTheme } from "./src/theme/ThemeContext";
import { formatTaskDate } from "./src/utils/formatTaskDate";

function phraseForWidgetNow(phrases: string[]): string {
  if (phrases.length === 0) return "";
  const idx = Math.floor(Date.now() / 7000) % phrases.length;
  return phrases[idx] ?? "";
}

function BootLoadingDots({
  rowStyle,
  dotStyle,
}: {
  rowStyle: ViewStyle;
  dotStyle: ViewStyle;
}) {
  const o1 = useRef(new Animated.Value(0.28)).current;
  const o2 = useRef(new Animated.Value(0.28)).current;
  const o3 = useRef(new Animated.Value(0.28)).current;

  useEffect(() => {
    const pulse = (v: Animated.Value, delayMs: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delayMs),
          Animated.timing(v, {
            toValue: 1,
            duration: 260,
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0.28,
            duration: 260,
            useNativeDriver: true,
          }),
        ]),
      );
    const x1 = pulse(o1, 0);
    const x2 = pulse(o2, 140);
    const x3 = pulse(o3, 280);
    x1.start();
    x2.start();
    x3.start();
    return () => {
      x1.stop();
      x2.stop();
      x3.stop();
    };
  }, [o1, o2, o3]);

  return (
    <View style={rowStyle}>
      <Animated.View style={[dotStyle, { opacity: o1 }]} />
      <Animated.View style={[dotStyle, { opacity: o2 }]} />
      <Animated.View style={[dotStyle, { opacity: o3 }]} />
    </View>
  );
}

function resolveBannerAspect(
  source: ImageSourcePropType,
  onResolved: (ratio: number) => void,
): void {
  try {
    const resolved = Image.resolveAssetSource(
      source as Parameters<typeof Image.resolveAssetSource>[0],
    );
    if (
      resolved &&
      typeof resolved.width === "number" &&
      typeof resolved.height === "number" &&
      resolved.width > 0 &&
      resolved.height > 0
    ) {
      onResolved(resolved.width / resolved.height);
      return;
    }
  } catch {}
  if (
    typeof source === "object" &&
    source !== null &&
    "uri" in source &&
    typeof (source as { uri?: string }).uri === "string"
  ) {
    const uri = (source as { uri: string }).uri;
    Image.getSize(
      uri,
      (w, h) => onResolved(w > 0 && h > 0 ? w / h : 16 / 9),
      () => onResolved(16 / 9),
    );
    return;
  }
  onResolved(16 / 9);
}

type ReminderPreset = "off" | "10s" | "10m" | "10h" | "custom";

function parseReminderSeconds(
  preset: ReminderPreset,
  customAmount: string,
  customUnit: "minutes" | "hours",
): "invalid" | { seconds: number | null } {
  if (preset === "off") return { seconds: null };
  if (preset === "10s") return { seconds: 10 };
  if (preset === "10m") return { seconds: 600 };
  if (preset === "10h") return { seconds: 36000 };
  const n = parseInt(customAmount.trim(), 10);
  if (!Number.isFinite(n) || n < 1) return "invalid";
  const mult = customUnit === "hours" ? 3600 : 60;
  const sec = n * mult;
  return { seconds: Math.min(sec, 86400 * 30) };
}

export default function App() {
  const { t, i18n: i18next } = useTranslation();
  const { mode, styles, colors } = useAppTheme();
  const [bootReady, setBootReady] = useState(false);

  useLayoutEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  const [nextTask, setNextTask] = useState<Task | null>(null);
  const [completed, setCompleted] = useState<Task[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const [reminderPreset, setReminderPreset] = useState<ReminderPreset>("off");
  const [reminderCustomAmount, setReminderCustomAmount] = useState("10");
  const [reminderCustomUnit, setReminderCustomUnit] = useState<
    "minutes" | "hours"
  >("minutes");
  const [refreshing, setRefreshing] = useState(0);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [showMotivationImages, setShowMotivationImages] = useState(true);
  const [showMotivationPhrases, setShowMotivationPhrases] = useState(true);
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);
  const [showAboutSheet, setShowAboutSheet] = useState(false);
  const [bannerImageSource, setBannerImageSource] =
    useState<BannerImageSourceKind>("default");
  const [customBannerUris, setCustomBannerUris] = useState<string[]>([]);
  const [motivationDisplayName, setMotivationDisplayName] = useState("");
  const [motivationCustomPhrases, setMotivationCustomPhrases] = useState<
    string[] | null
  >(null);
  const [settingsMotivationNameDraft, setSettingsMotivationNameDraft] =
    useState("");
  const [settingsMotivationPhrasesDraft, setSettingsMotivationPhrasesDraft] =
    useState("");
  const [doneSoundEnabled, setDoneSoundEnabled] = useState(true);
  const [doneSoundChoice, setDoneSoundChoice] = useState<DoneSoundChoice>(
    DEFAULT_DONE_SOUND_CHOICE,
  );
  const [doneSoundPreviewTick, setDoneSoundPreviewTick] = useState(0);

  const builtInBanners = useMemo(() => getBannerImages(), []);

  const chrome = useMemo(() => widgetChromeFromT(t), [t, i18next.language]);

  const motivationPhrases = useMemo(
    () =>
      buildMotivationPhrases(
        motivationDisplayName,
        motivationCustomPhrases,
        i18next.language,
        t("motivation.defaultName"),
      ),
    [motivationDisplayName, motivationCustomPhrases, i18next.language, t],
  );

  const appLocale: AppLocale = i18next.language === "pt-BR" ? "pt-BR" : "en";

  const motivationPhrasePlaceholderSeed =
    getMotivationPhraseTemplates(i18next.language)[0] ?? "";

  const showIosReminderClampHint = useMemo(() => {
    if (Platform.OS !== "ios") return false;
    if (reminderPreset === "10s") return true;
    if (reminderPreset !== "custom") return false;
    const n = parseInt(reminderCustomAmount.trim(), 10);
    if (!Number.isFinite(n) || n < 1) return false;
    const sec = reminderCustomUnit === "hours" ? n * 3600 : n * 60;
    return sec < 60;
  }, [reminderPreset, reminderCustomAmount, reminderCustomUnit]);

  const displayBannerSources = useMemo((): ImageSourcePropType[] => {
    if (bannerImageSource === "custom" && customBannerUris.length > 0) {
      return customBannerUris.map((u) => ({ uri: u }));
    }
    return builtInBanners;
  }, [bannerImageSource, customBannerUris, builtInBanners]);

  const bannerSlideSource = useMemo((): ImageSourcePropType | undefined => {
    const n = displayBannerSources.length;
    if (n === 0) return undefined;
    return displayBannerSources[bannerIndex % n];
  }, [displayBannerSources, bannerIndex]);

  const [bannerAspectRatio, setBannerAspectRatio] = useState(16 / 9);

  useEffect(() => {
    if (!bannerSlideSource) {
      setBannerAspectRatio(16 / 9);
      return;
    }
    resolveBannerAspect(bannerSlideSource, setBannerAspectRatio);
  }, [bannerSlideSource]);

  const { playDoneTone, previewTone } = useDoneSoundEngine(
    doneSoundChoice,
    doneSoundPreviewTick,
  );

  useEffect(() => {
    void (async () => {
      const saved = await loadAppLocale();
      const lng =
        saved ??
        normalizeDeviceLocaleTag(Localization.getLocales()[0]?.languageTag);
      await i18n.changeLanguage(lng);
      const s = await loadPersistedAppState();
      setShowMotivationImages(s.showMotivationImages);
      setShowMotivationPhrases(s.showMotivationPhrases);
      setBannerImageSource(s.bannerImageSource);
      setCustomBannerUris(s.customBannerUris);
      setMotivationDisplayName(s.motivationDisplayName);
      setMotivationCustomPhrases(s.motivationCustomPhrases);
      setDoneSoundEnabled(s.doneSoundEnabled);
      setDoneSoundChoice(s.doneSoundChoice);
      setBootReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!bootReady) return;
    void resyncAllTaskReminders();
  }, [bootReady]);

  useEffect(() => {
    if (!showInput) return;
    setReminderPreset("off");
    setReminderCustomAmount("10");
    setReminderCustomUnit("minutes");
  }, [showInput]);

  useEffect(() => {
    const id = setInterval(() => {
      setBannerIndex((i) => (i + 1) % Math.max(displayBannerSources.length, 1));
      setPhraseIndex((i) => (i + 1) % Math.max(motivationPhrases.length, 1));
    }, 7000);
    return () => clearInterval(id);
  }, [displayBannerSources.length, motivationPhrases.length]);

  useEffect(() => {
    if (!bootReady) return;
    updateWidget(
      null,
      null,
      false,
      "",
      "[]",
      null,
      showMotivationPhrases ? phraseForWidgetNow(motivationPhrases) : null,
      chrome,
    );
  }, [motivationPhrases, showMotivationPhrases, chrome, bootReady]);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true });
    log("App started");
    setupNotifications()
      .then(() => log("Notification channel created"))
      .catch((e) => log("Notification setup failed: " + String(e)));
    requestAllPermissions()
      .then((r) => log("Permissions: notifications=" + r.notifications))
      .catch((e) => log("Permission request failed: " + String(e)));
  }, []);

  const refresh = useCallback(async () => {
    const [task, completedList, allTasks] = await Promise.all([
      getNextTask(),
      getCompletedTasks(),
      getAllTasks(),
    ]);
    setNextTask(task);
    setCompleted(completedList);
    const json = JSON.stringify(allTasks);
    const phrase =
      task || !showMotivationPhrases
        ? null
        : phraseForWidgetNow(motivationPhrases);
    updateWidget(
      task?.instruction ?? null,
      task?.id ?? null,
      task ? isUrgent(task) : false,
      "",
      json,
      task?.createdAt ?? null,
      phrase,
      chrome,
    );
  }, [motivationPhrases, showMotivationPhrases, chrome]);

  useEffect(() => {
    refresh();
  }, [refresh, refreshing]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!nextTask) refresh();
    }, 7000);
    return () => clearInterval(interval);
  }, [nextTask, refresh]);

  const openSettings = useCallback(() => {
    setSettingsMotivationNameDraft(motivationDisplayName);
    setSettingsMotivationPhrasesDraft(
      motivationCustomPhrases?.join("\n") ?? "",
    );
    setShowSettingsSheet(true);
  }, [motivationDisplayName, motivationCustomPhrases]);

  const closeSettingsSheet = useCallback(() => {
    setShowSettingsSheet(false);
  }, []);

  const persistMotivationSettingsFromSheet = useCallback(async () => {
    const nameTrim = settingsMotivationNameDraft.trim();
    await saveMotivationDisplayName(nameTrim);
    setMotivationDisplayName(nameTrim);
    const raw = settingsMotivationPhrasesDraft
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const lines = raw.length === 0 ? null : raw;
    await saveMotivationPhraseLines(lines);
    setMotivationCustomPhrases(lines);
    setShowSettingsSheet(false);
    setRefreshing((r) => r + 1);
  }, [settingsMotivationNameDraft, settingsMotivationPhrasesDraft]);

  const alertDoneSoundFailure = useCallback(
    (r: Exclude<PickDoneSoundResult, { ok: true }>) => {
      if (r.reason === "canceled_or_empty") return;
      Alert.alert(
        t("alerts.importSoundTitle"),
        r.detail ?? t("alerts.importSoundFallback"),
      );
    },
    [t],
  );

  const applyPresetDoneSound = useCallback(
    async (presetId: DoneSoundPresetId) => {
      const prev = doneSoundChoice;
      const next: DoneSoundChoice = { kind: "preset", presetId };
      if (prev.kind === "custom" && isImportedDoneSoundUri(prev.uri)) {
        await deleteImportedDoneSound(prev.uri);
      }
      await saveDoneSoundChoice(next);
      setDoneSoundChoice(next);
    },
    [doneSoundChoice],
  );

  const importCustomDoneSound = useCallback(async () => {
    const r = await pickAndImportDoneSound();
    if (!r.ok) {
      alertDoneSoundFailure(r);
      return;
    }
    const prev = doneSoundChoice;
    if (prev.kind === "custom" && isImportedDoneSoundUri(prev.uri)) {
      await deleteImportedDoneSound(prev.uri);
    }
    const choice: DoneSoundChoice = { kind: "custom", uri: r.path };
    await saveDoneSoundChoice(choice);
    setDoneSoundChoice(choice);
    setDoneSoundPreviewTick((t) => t + 1);
  }, [doneSoundChoice, alertDoneSoundFailure]);

  const handleDone = async () => {
    if (!nextTask) return;
    if (doneSoundEnabled) {
      await playDoneTone();
    }
    await completeTask(nextTask.id);
    setRefreshing((r) => r + 1);
  };

  const handleSnooze = async () => {
    if (!nextTask) return;
    await snoozeTask(nextTask.id);
    setRefreshing((r) => r + 1);
  };

  const handleAdd = async () => {
    const text = input.trim();
    if (!text) return;
    const parsed = parseReminderSeconds(
      reminderPreset,
      reminderCustomAmount,
      reminderCustomUnit,
    );
    if (parsed === "invalid") {
      Alert.alert(
        t("alerts.reminderCustomInvalidTitle"),
        t("alerts.reminderCustomInvalidMsg"),
      );
      return;
    }
    log("Adding task: " + text);
    await addTask(text, urgent, parsed.seconds);
    setInput("");
    setUrgent(false);
    setShowInput(false);
    setRefreshing((r) => r + 1);
  };

  const phraseSlide =
    motivationPhrases[phraseIndex % Math.max(motivationPhrases.length, 1)] ??
    "";

  if (!bootReady) {
    return (
      <View style={styles.bootScreen}>
        <StatusBar style={mode === "light" ? "dark" : "light"} />
        <View style={styles.bootSpinnerWrap}>
          <ActivityIndicator size="large" color={colors.doneLink} />
        </View>
        <Text style={styles.bootTitle}>{t("main.bootTitle")}</Text>
        <Text style={styles.bootSubtitle}>{t("main.bootSubtitle")}</Text>
        <BootLoadingDots
          rowStyle={styles.bootDotsRow}
          dotStyle={styles.bootDot}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
    >
      <StatusBar style={mode === "light" ? "dark" : "light"} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <Text style={styles.label}>{t("header.next")}</Text>
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("header.aboutA11y")}
                onPress={() => setShowAboutSheet(true)}
                testID="about-trigger"
              >
                <Text style={styles.aboutHeaderBtn}>{t("header.about")}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("header.settingsA11y")}
                style={styles.configIconHit}
                onPress={openSettings}
                testID="settings-trigger"
              >
                <View style={styles.configIcon}>
                  <View style={styles.configIconRow}>
                    <View style={styles.configIconDot} />
                    <View style={styles.configIconDot} />
                    <View style={styles.configIconDot} />
                  </View>
                  <View style={styles.configIconBar} />
                </View>
              </Pressable>
            </View>
          </View>

          <View style={styles.homeFocusCard}>
            {nextTask ? (
              <>
                {isUrgent(nextTask) ? (
                  <View style={styles.taskHeader}>
                    <View style={styles.urgentBadge}>
                      <Text style={styles.urgentText}>
                        {t("main.urgentBadge")}
                      </Text>
                    </View>
                  </View>
                ) : null}
                <Text style={styles.instruction}>{nextTask.instruction}</Text>
                <View style={styles.homeTaskActions}>
                  <Pressable
                    style={[
                      styles.button,
                      styles.done,
                      styles.homeTaskActionGrow,
                    ]}
                    onPress={handleDone}
                    testID="task-done"
                  >
                    <Text style={styles.buttonText}>{t("main.done")}</Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.button,
                      styles.snooze,
                      styles.homeTaskActionGrow,
                    ]}
                    onPress={handleSnooze}
                    testID="task-snooze"
                  >
                    <Text style={styles.snoozeText}>{t("main.snooze")}</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <Pressable
                style={styles.homeEmptyTapZone}
                onPress={() => setShowInput(true)}
                accessibilityRole="button"
                accessibilityLabel={t("main.empty")}
                testID="empty-state-open-capture"
              >
                <Text style={[styles.empty, styles.homeEmptyInCard]}>
                  {t("main.empty")}
                </Text>
              </Pressable>
            )}
          </View>

          {showInput ? (
            <View style={styles.homeCaptureCard}>
              <TextInput
                style={styles.homeCaptureInput}
                placeholder={t("main.placeholder")}
                placeholderTextColor={colors.placeholderMain}
                value={input}
                onChangeText={setInput}
                testID="task-input"
                onSubmitEditing={handleAdd}
                autoFocus
                returnKeyType="done"
              />
              <View style={styles.homeReminderSection}>
                <Text style={styles.homeReminderLabel}>
                  {t("main.reminderSection")}
                </Text>
                <View style={styles.homeReminderPicker}>
                  {(
                    [
                      ["off", t("main.reminderOff")],
                      ["10s", t("main.reminder10s")],
                      ["10m", t("main.reminder10m")],
                      ["10h", t("main.reminder10h")],
                      ["custom", t("main.reminderCustom")],
                    ] as [ReminderPreset, string][]
                  ).map(([key, label]) => (
                    <Pressable
                      key={key}
                      style={[
                        styles.homeReminderChip,
                        reminderPreset === key && styles.homeReminderChipActive,
                      ]}
                      onPress={() => setReminderPreset(key)}
                    >
                      <Text
                        style={[
                          styles.homeReminderChipText,
                          reminderPreset === key &&
                            styles.homeReminderChipTextActive,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {reminderPreset === "custom" ? (
                  <View style={styles.homeReminderCustomRow}>
                    <TextInput
                      style={styles.homeReminderAmountInput}
                      placeholder={t("main.reminderAmountPlaceholder")}
                      placeholderTextColor={colors.placeholderMain}
                      value={reminderCustomAmount}
                      onChangeText={setReminderCustomAmount}
                      keyboardType="number-pad"
                      testID="reminder-custom-amount"
                    />
                    <Pressable
                      style={[
                        styles.homeReminderChip,
                        reminderCustomUnit === "minutes" &&
                          styles.homeReminderChipActive,
                      ]}
                      onPress={() => setReminderCustomUnit("minutes")}
                    >
                      <Text
                        style={[
                          styles.homeReminderChipText,
                          reminderCustomUnit === "minutes" &&
                            styles.homeReminderChipTextActive,
                        ]}
                      >
                        {t("main.reminderMinutes")}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.homeReminderChip,
                        reminderCustomUnit === "hours" &&
                          styles.homeReminderChipActive,
                      ]}
                      onPress={() => setReminderCustomUnit("hours")}
                    >
                      <Text
                        style={[
                          styles.homeReminderChipText,
                          reminderCustomUnit === "hours" &&
                            styles.homeReminderChipTextActive,
                        ]}
                      >
                        {t("main.reminderHours")}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
                {showIosReminderClampHint ? (
                  <Text style={styles.homeReminderHint}>
                    {t("main.reminderIosRepeatNote")}
                  </Text>
                ) : null}
              </View>
              <View style={styles.homeQuickActionsRow}>
                <Pressable
                  style={[
                    styles.homeUrgentInRow,
                    urgent && styles.urgentToggleOn,
                  ]}
                  onPress={() => setUrgent((u) => !u)}
                  testID="urgent-toggle"
                >
                  <Text
                    style={[
                      styles.urgentToggleText,
                      urgent && styles.urgentToggleTextOn,
                    ]}
                  >
                    {t("main.urgentToggle")}
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.button, styles.done, styles.homeAddSubmitBtn]}
                  onPress={handleAdd}
                  testID="add-task-btn"
                >
                  <Text style={styles.buttonText}>{t("main.add")}</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              style={styles.homePrimaryAdd}
              onPress={() => setShowInput(true)}
              testID="add-task-trigger"
            >
              <Text style={styles.homePrimaryAddText}>
                {t("main.addTrigger")}
              </Text>
            </Pressable>
          )}

          {(showMotivationImages && bannerSlideSource) ||
          showMotivationPhrases ? (
            <>
              <View style={styles.homeMotivationRule} />
              <View style={styles.homeMotivationSection}>
                {showMotivationImages && bannerSlideSource ? (
                  <View
                    style={[
                      styles.homeMotivationImageWrap,
                      { aspectRatio: bannerAspectRatio },
                    ]}
                  >
                    <Image
                      source={bannerSlideSource}
                      style={styles.homeMotivationImage}
                      resizeMode="contain"
                    />
                  </View>
                ) : null}
                {showMotivationPhrases ? (
                  <Text style={styles.homePhrase}>{phraseSlide}</Text>
                ) : null}
              </View>
            </>
          ) : null}

          <Pressable
            style={[styles.historyTrigger, styles.homeHistoryLedger]}
            onPress={() => setShowHistory((h) => !h)}
            testID="history-trigger"
          >
            <Text style={styles.historyTriggerText}>
              {showHistory ? t("history.hide") : t("history.show")}{" "}
              {t("history.suffix")} ({completed.length})
            </Text>
          </Pressable>
          {showHistory && completed.length > 0 && (
            <View style={styles.history}>
              {completed.slice(0, 20).map((t) => (
                <View key={t.id} style={styles.historyItem}>
                  <Text style={styles.historyEmoji}>✓</Text>
                  <Text style={styles.historyTask}>{t.instruction}</Text>
                  <Text style={styles.historyDate}>
                    {t.completedAt ? formatTaskDate(t.completedAt) : ""}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
      <AboutModal
        visible={showAboutSheet}
        onRequestClose={() => setShowAboutSheet(false)}
      />
      <SettingsModal
        visible={showSettingsSheet}
        onRequestClose={closeSettingsSheet}
        appLocale={appLocale}
        onSelectLocale={(locale) => {
          void (async () => {
            await saveAppLocale(locale);
            await i18next.changeLanguage(locale);
            setRefreshing((r) => r + 1);
          })();
        }}
        motivationPhrasePlaceholderSeed={motivationPhrasePlaceholderSeed}
        showMotivationImages={showMotivationImages}
        onToggleMotivationImages={(v) => {
          void (async () => {
            setShowMotivationImages(v);
            await saveShowMotivationImages(v);
          })();
        }}
        showMotivationPhrases={showMotivationPhrases}
        onToggleMotivationPhrases={(v) => {
          void (async () => {
            setShowMotivationPhrases(v);
            await saveShowMotivationPhrases(v);
            setRefreshing((r) => r + 1);
          })();
        }}
        doneSoundEnabled={doneSoundEnabled}
        onToggleDoneSound={(v) => {
          void (async () => {
            setDoneSoundEnabled(v);
            await saveDoneSoundEnabled(v);
          })();
        }}
        doneSoundChoice={doneSoundChoice}
        onSelectPresetSound={(id) => {
          void applyPresetDoneSound(id);
        }}
        onImportCustomSound={importCustomDoneSound}
        onPreviewSound={previewTone}
        bannerImageSource={bannerImageSource}
        onSelectBannerDefault={() => {
          void (async () => {
            await saveBannerImageSource("default");
            setBannerImageSource("default");
          })();
        }}
        onSelectBannerCustom={() => {
          void (async () => {
            await saveBannerImageSource("custom");
            setBannerImageSource("custom");
          })();
        }}
        customBannerUris={customBannerUris}
        onAddMotivationPhotos={() => {
          void (async () => {
            const r = await pickAndImportMotivationImages();
            if (!r.ok) {
              if (r.reason !== "canceled_or_empty") {
                Alert.alert(
                  t("alerts.photosTitle"),
                  r.reason === "permission_denied"
                    ? t("alerts.photosPermission")
                    : r.reason === "native_unavailable"
                      ? t("alerts.photosUnavailable")
                      : t("alerts.photosFailed"),
                );
              }
              return;
            }
            const merged = [...customBannerUris, ...r.paths];
            setCustomBannerUris(merged);
            await saveCustomBannerPaths(merged);
          })();
        }}
        onRemoveMotivationPhoto={(uri) => {
          void (async () => {
            await deleteMotivationBannerFile(uri);
            const next = customBannerUris.filter((u) => u !== uri);
            setCustomBannerUris(next);
            await saveCustomBannerPaths(next);
          })();
        }}
        motivationNameDraft={settingsMotivationNameDraft}
        onMotivationNameDraftChange={setSettingsMotivationNameDraft}
        motivationPhrasesDraft={settingsMotivationPhrasesDraft}
        onMotivationPhrasesDraftChange={setSettingsMotivationPhrasesDraft}
        onUseBuiltinMotivationPhrases={() => {
          void (async () => {
            setSettingsMotivationPhrasesDraft("");
            await saveMotivationPhraseLines(null);
            setMotivationCustomPhrases(null);
            setRefreshing((r) => r + 1);
          })();
        }}
        onLoadStartingPhraseTemplates={() => {
          setSettingsMotivationPhrasesDraft(
            getMotivationPhraseTemplates(i18next.language).join("\n"),
          );
        }}
        onConfirmSettingsSheet={persistMotivationSettingsFromSheet}
      />
    </KeyboardAvoidingView>
  );
}
