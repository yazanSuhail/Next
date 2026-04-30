import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import i18n from "../i18n/i18n";
import type { Task } from "../shared/types";
import {
  buildReminderNotificationContent,
  effectiveRepeatIntervalSec,
  type ReminderOsFamily,
} from "./taskReminderLogic";
import { log } from "./logger";

const MAP_KEY = "@next_task_reminder_notif_ids";

function osFamily(): ReminderOsFamily {
  return Platform.OS === "ios" ? "ios" : "other";
}

async function loadIdMap(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(MAP_KEY);
    if (!raw) return {};
    const o = JSON.parse(raw) as unknown;
    return o && typeof o === "object"
      ? { ...(o as Record<string, string>) }
      : {};
  } catch {
    return {};
  }
}

async function saveIdMap(map: Record<string, string>): Promise<void> {
  await AsyncStorage.setItem(MAP_KEY, JSON.stringify(map));
}

export async function cancelTaskReminder(taskId: string): Promise<void> {
  try {
    const map = await loadIdMap();
    const nid = map[taskId];
    if (!nid) return;
    await Notifications.cancelScheduledNotificationAsync(nid);
    delete map[taskId];
    await saveIdMap(map);
  } catch (e) {
    log(`cancelTaskReminder: ${String(e)}`);
  }
}

export async function scheduleTaskReminder(task: Task): Promise<void> {
  const raw =
    task.reminderIntervalSec !== undefined && task.reminderIntervalSec !== null
      ? task.reminderIntervalSec
      : null;
  if (raw === null || raw <= 0) return;

  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      const r = await Notifications.requestPermissionsAsync();
      if (r.status !== "granted") return;
    }

    await cancelTaskReminder(task.id);

    const seconds = effectiveRepeatIntervalSec(raw, osFamily());
    const copy = buildReminderNotificationContent(
      task.instruction,
      {
        subtitlePending: i18n.t("notifications.reminderSubtitlePending"),
        bodyPending: i18n.t("notifications.reminderBodyIndependent"),
        untitledTask: i18n.t("notifications.reminderUntitledTask"),
      },
      80,
    );

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: copy.title,
        subtitle: copy.subtitle,
        body: copy.body,
        data: {
          taskId: task.id,
          kind: "taskReminder",
          instruction: task.instruction,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        repeats: true,
        ...(Platform.OS === "android" ? { channelId: "reminders" } : {}),
      },
    });

    const map = await loadIdMap();
    map[task.id] = identifier;
    await saveIdMap(map);
  } catch (e) {
    log(`scheduleTaskReminder: ${String(e)}`);
  }
}

export async function resyncAllTaskReminders(): Promise<void> {
  try {
    const map = await loadIdMap();
    for (const nid of Object.values(map)) {
      try {
        await Notifications.cancelScheduledNotificationAsync(nid);
      } catch {
        /* ignore */
      }
    }
    await AsyncStorage.removeItem(MAP_KEY);
    const { getAllTasks } = await import("./tasks");
    const tasks = await getAllTasks();
    for (const t of tasks) {
      if (t.status === "completed") continue;
      if (!t.reminderIntervalSec || t.reminderIntervalSec <= 0) continue;
      await scheduleTaskReminder(t);
    }
  } catch (e) {
    log(`resyncAllTaskReminders: ${String(e)}`);
  }
}
