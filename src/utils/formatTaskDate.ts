export function formatTaskDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const today = now.toDateString();
  const taskDay = d.toDateString();
  if (taskDay === today)
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}
