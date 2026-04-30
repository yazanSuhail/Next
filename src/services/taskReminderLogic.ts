export type ReminderOsFamily = "ios" | "other";

export function clipInstruction(s: string, max: number): string {
  const t = s.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export function effectiveRepeatIntervalSec(
  requested: number,
  os: ReminderOsFamily,
): number {
  const sec = Math.max(1, Math.floor(requested));
  if (os === "ios") {
    return sec < 60 ? 60 : sec;
  }
  return sec;
}

export type ReminderNotificationLabels = {
  subtitlePending: string;
  bodyPending: string;
  untitledTask: string;
};

export function buildReminderNotificationContent(
  instruction: string,
  labels: ReminderNotificationLabels,
  titleMaxLen = 80,
): { title: string; subtitle: string; body: string } {
  const preview =
    clipInstruction(instruction, titleMaxLen) || labels.untitledTask;
  return {
    title: preview,
    subtitle: labels.subtitlePending,
    body: labels.bodyPending,
  };
}
