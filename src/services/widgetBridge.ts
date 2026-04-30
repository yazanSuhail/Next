import type { TFunction } from "i18next";
import { InteractionManager, NativeModules, Platform } from "react-native";
import { requireNativeModule } from "expo";
import NextWidget from "../widgets/NextWidget";

const { WidgetBridge } = NativeModules;
let ExpoWidgets: { reloadAllWidgets?: () => void } | null = null;
if (Platform.OS === "ios") {
  try {
    ExpoWidgets = requireNativeModule("ExpoWidgets");
  } catch (_) {}
}

export type WidgetChrome = {
  next: string;
  emptyPrompt: string;
  urgent: string;
  done: string;
};

export function widgetChromeFromT(t: TFunction): WidgetChrome {
  return {
    next: t("widget.next"),
    emptyPrompt: t("widget.emptyPrompt"),
    urgent: t("widget.urgent"),
    done: t("widget.done"),
  };
}

export function updateWidget(
  task: string | null,
  taskId: string | null,
  isUrgent: boolean,
  emoji: string,
  tasksJson: string,
  createdAt: number | null,
  phrase: string | null,
  chrome: WidgetChrome,
): void {
  try {
    if (Platform.OS === "android" && WidgetBridge) {
      WidgetBridge.setTasks(tasksJson);
      WidgetBridge.updateWidget(
        task,
        taskId ?? "",
        isUrgent,
        emoji,
        createdAt ? createdAt : 0,
        phrase ?? "",
        chrome.next,
        chrome.emptyPrompt,
        chrome.urgent,
        chrome.done,
      );
    }
    if (Platform.OS === "ios") {
      const props = {
        task,
        taskId,
        isUrgent,
        emoji,
        tasksJson,
        createdAt,
        phrase,
        chrome,
      };
      NextWidget.updateSnapshot(props);
      InteractionManager.runAfterInteractions(() => {
        setTimeout(() => {
          NextWidget.reload();
          ExpoWidgets?.reloadAllWidgets?.();
        }, 250);
      });
    }
  } catch (_) {}
}
