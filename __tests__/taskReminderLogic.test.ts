import {
  buildReminderNotificationContent,
  clipInstruction,
  effectiveRepeatIntervalSec,
} from "../src/services/taskReminderLogic";

describe("taskReminderLogic", () => {
  describe("clipInstruction", () => {
    it("returns trimmed text when within max", () => {
      expect(clipInstruction("  hello  ", 10)).toBe("hello");
    });

    it("truncates with ellipsis when longer than max", () => {
      expect(clipInstruction("abcdefghijkl", 5)).toBe("abcd…");
    });
  });

  describe("effectiveRepeatIntervalSec", () => {
    it("clamps below 60 seconds to 60 on iOS", () => {
      expect(effectiveRepeatIntervalSec(10, "ios")).toBe(60);
      expect(effectiveRepeatIntervalSec(59, "ios")).toBe(60);
    });

    it("keeps 60+ seconds on iOS", () => {
      expect(effectiveRepeatIntervalSec(3600, "ios")).toBe(3600);
    });

    it("allows short intervals on non-iOS", () => {
      expect(effectiveRepeatIntervalSec(10, "other")).toBe(10);
    });

    it("floors fractional seconds", () => {
      expect(effectiveRepeatIntervalSec(10.9, "other")).toBe(10);
    });
  });

  describe("buildReminderNotificationContent", () => {
    const labels = {
      subtitlePending: "Not done",
      bodyPending: "Independent body",
      untitledTask: "Untitled",
    };

    it("uses instruction as title and passes subtitle/body", () => {
      const c = buildReminderNotificationContent("Task C label", labels, 80);
      expect(c.title).toBe("Task C label");
      expect(c.subtitle).toBe("Not done");
      expect(c.body).toBe("Independent body");
    });

    it("produces different titles for different tasks", () => {
      const a = buildReminderNotificationContent("Task A", labels, 80);
      const b = buildReminderNotificationContent("Task B one hour", labels, 80);
      expect(a.title).not.toBe(b.title);
      expect(b.title).toBe("Task B one hour");
    });

    it("uses untitled fallback when instruction empty", () => {
      const c = buildReminderNotificationContent("   ", labels, 80);
      expect(c.title).toBe("Untitled");
    });

    it("truncates long titles", () => {
      const long = "x".repeat(100);
      const c = buildReminderNotificationContent(long, labels, 20);
      expect(c.title.length).toBeLessThanOrEqual(20);
      expect(c.title.endsWith("…")).toBe(true);
    });
  });
});
