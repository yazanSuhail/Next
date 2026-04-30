import { useTranslation } from "react-i18next";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAppTheme } from "../theme/ThemeContext";
import type { BannerImageSourceKind } from "../services/bannerPreferences";
import type { AppLocale } from "../services/localePreferences";
import type {
  DoneSoundChoice,
  DoneSoundPresetId,
} from "../services/doneSoundPreferences";

export type SettingsModalProps = {
  visible: boolean;
  onRequestClose: () => void;
  appLocale: AppLocale;
  onSelectLocale: (locale: AppLocale) => void;
  motivationPhrasePlaceholderSeed: string;
  showMotivationImages: boolean;
  onToggleMotivationImages: (value: boolean) => void;
  showMotivationPhrases: boolean;
  onToggleMotivationPhrases: (value: boolean) => void;
  doneSoundEnabled: boolean;
  onToggleDoneSound: (value: boolean) => void;
  doneSoundChoice: DoneSoundChoice;
  onSelectPresetSound: (presetId: DoneSoundPresetId) => void;
  onImportCustomSound: () => void;
  onPreviewSound: () => void;
  bannerImageSource: BannerImageSourceKind;
  onSelectBannerDefault: () => void;
  onSelectBannerCustom: () => void;
  customBannerUris: string[];
  onAddMotivationPhotos: () => void;
  onRemoveMotivationPhoto: (uri: string) => void;
  motivationNameDraft: string;
  onMotivationNameDraftChange: (text: string) => void;
  motivationPhrasesDraft: string;
  onMotivationPhrasesDraftChange: (text: string) => void;
  onUseBuiltinMotivationPhrases: () => void;
  onLoadStartingPhraseTemplates: () => void;
  onConfirmSettingsSheet: () => void;
};

export function SettingsModal({
  visible,
  onRequestClose,
  appLocale,
  onSelectLocale,
  motivationPhrasePlaceholderSeed,
  showMotivationImages,
  onToggleMotivationImages,
  showMotivationPhrases,
  onToggleMotivationPhrases,
  doneSoundEnabled,
  onToggleDoneSound,
  doneSoundChoice,
  onSelectPresetSound,
  onImportCustomSound,
  onPreviewSound,
  bannerImageSource,
  onSelectBannerDefault,
  onSelectBannerCustom,
  customBannerUris,
  onAddMotivationPhotos,
  onRemoveMotivationPhoto,
  motivationNameDraft,
  onMotivationNameDraftChange,
  motivationPhrasesDraft,
  onMotivationPhrasesDraftChange,
  onUseBuiltinMotivationPhrases,
  onLoadStartingPhraseTemplates,
  onConfirmSettingsSheet,
}: SettingsModalProps) {
  const { t } = useTranslation();
  const { mode, setMode, styles, colors } = useAppTheme();
  const switchTrack = {
    false: colors.switchTrackFalse,
    true: colors.switchTrackTrue,
  } as const;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
    >
      <View style={styles.settingsModalRoot}>
        <Pressable style={styles.settingsBackdrop} onPress={onRequestClose} />
        <View style={styles.settingsSheet}>
          <Text style={styles.settingsSheetTitle}>{t("settings.title")}</Text>
          <ScrollView
            style={styles.settingsScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.settingsBlock}>
              <Text style={styles.settingsBlockLabel}>
                {t("settings.language")}
              </Text>
              <View style={styles.sourcePicker}>
                <Pressable
                  style={[
                    styles.sourceChip,
                    appLocale === "en" && styles.sourceChipActive,
                  ]}
                  onPress={() => onSelectLocale("en")}
                >
                  <Text
                    style={[
                      styles.sourceChipText,
                      appLocale === "en" && styles.sourceChipTextActive,
                    ]}
                  >
                    {t("settings.languageEnglish")}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.sourceChip,
                    appLocale === "pt-BR" && styles.sourceChipActive,
                  ]}
                  onPress={() => onSelectLocale("pt-BR")}
                >
                  <Text
                    style={[
                      styles.sourceChipText,
                      appLocale === "pt-BR" && styles.sourceChipTextActive,
                    ]}
                  >
                    {t("settings.languagePortugueseBrazil")}
                  </Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsRowLabel}>
                {t("settings.darkMode")}
              </Text>
              <Switch
                value={mode === "dark"}
                onValueChange={(v) => setMode(v ? "dark" : "light")}
                trackColor={switchTrack}
                thumbColor={
                  mode === "dark" ? colors.switchThumbOn : colors.switchThumbOff
                }
              />
            </View>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsRowLabel}>
                {t("settings.motivationImages")}
              </Text>
              <Switch
                value={showMotivationImages}
                onValueChange={onToggleMotivationImages}
                trackColor={switchTrack}
                thumbColor={
                  showMotivationImages
                    ? colors.switchThumbOn
                    : colors.switchThumbOff
                }
              />
            </View>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsRowLabel}>
                {t("settings.motivationPhrasesToggle")}
              </Text>
              <Switch
                value={showMotivationPhrases}
                onValueChange={onToggleMotivationPhrases}
                trackColor={switchTrack}
                thumbColor={
                  showMotivationPhrases
                    ? colors.switchThumbOn
                    : colors.switchThumbOff
                }
              />
            </View>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsRowLabel}>
                {t("settings.doneSound")}
              </Text>
              <Switch
                value={doneSoundEnabled}
                onValueChange={onToggleDoneSound}
                trackColor={switchTrack}
                thumbColor={
                  doneSoundEnabled
                    ? colors.switchThumbOn
                    : colors.switchThumbOff
                }
              />
            </View>
            <View style={styles.settingsBlock}>
              <Text style={styles.settingsBlockLabel}>
                {t("settings.doneSoundTone")}
              </Text>
              <View style={styles.sourcePicker}>
                <Pressable
                  style={[
                    styles.sourceChip,
                    doneSoundChoice.kind === "preset" &&
                      doneSoundChoice.presetId === "classic" &&
                      styles.sourceChipActive,
                  ]}
                  onPress={() => void onSelectPresetSound("classic")}
                >
                  <Text
                    style={[
                      styles.sourceChipText,
                      doneSoundChoice.kind === "preset" &&
                        doneSoundChoice.presetId === "classic" &&
                        styles.sourceChipTextActive,
                    ]}
                  >
                    {t("doneSoundUi.presets.classic")}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.sourceChip,
                    doneSoundChoice.kind === "preset" &&
                      doneSoundChoice.presetId === "woo" &&
                      styles.sourceChipActive,
                  ]}
                  onPress={() => void onSelectPresetSound("woo")}
                >
                  <Text
                    style={[
                      styles.sourceChipText,
                      doneSoundChoice.kind === "preset" &&
                        doneSoundChoice.presetId === "woo" &&
                        styles.sourceChipTextActive,
                    ]}
                  >
                    {t("doneSoundUi.presets.woo")}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.sourceChip,
                    doneSoundChoice.kind === "custom" &&
                      styles.sourceChipActive,
                  ]}
                  onPress={() => {
                    if (doneSoundChoice.kind === "custom") return;
                    void onImportCustomSound();
                  }}
                >
                  <Text
                    style={[
                      styles.sourceChipText,
                      doneSoundChoice.kind === "custom" &&
                        styles.sourceChipTextActive,
                    ]}
                  >
                    {t("doneSoundUi.myFile")}
                  </Text>
                </Pressable>
              </View>
              {doneSoundChoice.kind === "custom" && (
                <Pressable
                  style={styles.addPhotosBtn}
                  onPress={() => void onImportCustomSound()}
                >
                  <Text style={styles.addPhotosBtnText}>
                    {t("doneSoundUi.replaceAudio")}
                  </Text>
                </Pressable>
              )}
              <View style={styles.doneSoundPreviewActions}>
                <Pressable
                  style={styles.settingsSecondaryBtn}
                  onPress={onPreviewSound}
                >
                  <Text style={styles.settingsSecondaryBtnText}>
                    {t("doneSoundUi.previewTone")}
                  </Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.settingsBlock}>
              <Text style={styles.settingsBlockLabel}>
                {t("settings.pictureSource")}
              </Text>
              <View style={styles.sourcePicker}>
                <Pressable
                  style={[
                    styles.sourceChip,
                    bannerImageSource === "default" && styles.sourceChipActive,
                  ]}
                  onPress={onSelectBannerDefault}
                >
                  <Text
                    style={[
                      styles.sourceChipText,
                      bannerImageSource === "default" &&
                        styles.sourceChipTextActive,
                    ]}
                  >
                    {t("settings.appDefaults")}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.sourceChip,
                    bannerImageSource === "custom" && styles.sourceChipActive,
                  ]}
                  onPress={onSelectBannerCustom}
                >
                  <Text
                    style={[
                      styles.sourceChipText,
                      bannerImageSource === "custom" &&
                        styles.sourceChipTextActive,
                    ]}
                  >
                    {t("settings.myPhotos")}
                  </Text>
                </Pressable>
              </View>
              {bannerImageSource === "custom" && Platform.OS !== "web" && (
                <>
                  <Pressable
                    style={styles.addPhotosBtn}
                    onPress={() => void onAddMotivationPhotos()}
                  >
                    <Text style={styles.addPhotosBtnText}>
                      {t("settings.addPhotos")}
                    </Text>
                  </Pressable>
                  {Platform.OS === "ios" && (
                    <Text style={styles.settingsHint}>
                      {t("settings.photoHintIos")}
                    </Text>
                  )}
                  {customBannerUris.length === 0 ? (
                    <Text style={styles.settingsHint}>
                      {t("settings.photoHintEmpty")}
                    </Text>
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.thumbStrip}
                      contentContainerStyle={styles.thumbStripContent}
                    >
                      {customBannerUris.map((uri) => (
                        <View key={uri} style={styles.thumbCell}>
                          <Image source={{ uri }} style={styles.thumbImage} />
                          <Pressable
                            style={styles.thumbRemove}
                            onPress={() => void onRemoveMotivationPhoto(uri)}
                            hitSlop={8}
                          >
                            <Text style={styles.thumbRemoveText}>×</Text>
                          </Pressable>
                        </View>
                      ))}
                    </ScrollView>
                  )}
                </>
              )}
              {bannerImageSource === "custom" && Platform.OS === "web" && (
                <Text style={styles.settingsHint}>
                  {t("settings.photoHintWeb")}
                </Text>
              )}
            </View>
            <View style={styles.settingsBlock}>
              <Text style={styles.settingsBlockLabel}>
                {t("settings.phrasesSection")}
              </Text>
              <Text style={styles.settingsFieldLabel}>
                {t("settings.theirName")}
              </Text>
              <TextInput
                style={styles.settingsTextInput}
                placeholder={t("settings.namePlaceholder")}
                placeholderTextColor={colors.placeholderMain}
                value={motivationNameDraft}
                onChangeText={onMotivationNameDraftChange}
                autoCapitalize="words"
                autoCorrect={false}
              />
              <Text style={styles.settingsFieldLabel}>
                {t("settings.phrasesOptional")}
              </Text>
              <Text style={styles.settingsHint}>
                {t("settings.phrasesHint", { token: "{name}" })}
              </Text>
              <TextInput
                style={styles.settingsMultilineInput}
                placeholder={`${motivationPhrasePlaceholderSeed}\n...`}
                placeholderTextColor={colors.placeholderSubtle}
                value={motivationPhrasesDraft}
                onChangeText={onMotivationPhrasesDraftChange}
                multiline
                textAlignVertical="top"
              />
              <View style={styles.settingsPhraseActions}>
                <Pressable
                  style={styles.settingsSecondaryBtn}
                  onPress={onUseBuiltinMotivationPhrases}
                >
                  <Text style={styles.settingsSecondaryBtnText}>
                    {t("settings.useBuiltinPhrases")}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.settingsSecondaryBtn}
                  onPress={onLoadStartingPhraseTemplates}
                >
                  <Text style={styles.settingsSecondaryBtnText}>
                    {t("settings.editStartingList")}
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
          <Pressable
            style={styles.settingsDoneBtn}
            onPress={() => void onConfirmSettingsSheet()}
          >
            <Text style={styles.settingsDoneText}>{t("settings.done")}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
