export type TaskStatus = "pending" | "snoozed" | "completed";

export interface Task {
  id: string;
  instruction: string;
  status: TaskStatus;
  snoozedUntil: number | null;
  createdAt: number;
  completedAt: number | null;
  urgent?: boolean;
  reminderIntervalSec?: number | null;
}

const OVERDUE_HOURS = 24;

export function isOverdue(task: Task): boolean {
  if (task.status !== "pending") return false;
  const hours = (Date.now() - task.createdAt) / (1000 * 60 * 60);
  return hours >= OVERDUE_HOURS;
}

export function isUrgent(task: Task): boolean {
  return task.urgent === true || isOverdue(task);
}
