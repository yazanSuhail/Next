import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useAppTheme } from "../theme/ThemeContext";

export type AboutModalProps = {
  visible: boolean;
  onRequestClose: () => void;
};

export function AboutModal({ visible, onRequestClose }: AboutModalProps) {
  const { t } = useTranslation();
  const { styles } = useAppTheme();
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
          <Text style={styles.settingsSheetTitle}>{t("about.title")}</Text>
          <ScrollView
            style={styles.settingsScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.aboutLead}>{t("about.lead")}</Text>
            <Text style={styles.aboutSectionTitle}>
              {t("about.sectionAdhd")}
            </Text>
            <Text style={styles.aboutParagraph}>{t("about.p1")}</Text>
            <Text style={styles.aboutParagraph}>{t("about.p2")}</Text>
            <Text style={styles.aboutParagraph}>{t("about.p3")}</Text>
            <Text style={styles.aboutDisclaimer}>{t("about.disclaimer")}</Text>
          </ScrollView>
          <Pressable
            style={styles.settingsDoneBtn}
            onPress={onRequestClose}
            accessibilityRole="button"
            accessibilityLabel={t("about.closeA11y")}
          >
            <Text style={styles.settingsDoneText}>{t("about.done")}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
