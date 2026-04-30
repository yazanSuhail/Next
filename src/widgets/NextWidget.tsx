import { Text, VStack } from "@expo/ui/swift-ui";
import { createWidget, WidgetBase } from "expo-widgets";
import {
  background,
  foregroundStyle,
  padding,
} from "@expo/ui/swift-ui/modifiers";

type WidgetChrome = {
  next: string;
  emptyPrompt: string;
  urgent: string;
  done: string;
};

type NextWidgetProps = {
  task: string | null;
  taskId: string | null;
  isUrgent: boolean;
  emoji: string;
  tasksJson: string;
  createdAt: number | null;
  phrase: string | null;
  chrome?: WidgetChrome | null;
};

const DEFAULT_CHROME: WidgetChrome = {
  next: "NEXT",
  emptyPrompt: "What is the next action?",
  urgent: "URGENT",
  done: "DONE",
};

const NextWidgetView = (props: WidgetBase<NextWidgetProps>) => {
  "widget";
  const { task, emoji, isUrgent, family, phrase } = props ?? {};
  const chrome = props?.chrome ?? DEFAULT_CHROME;
  const displayTask =
    task && String(task).trim()
      ? String(task)
      : phrase && String(phrase).trim()
        ? String(phrase)
        : chrome.emptyPrompt;
  const displayEmoji = emoji ?? "🌱";

  const baseModifiers = [background("#0f0f0f"), padding({ all: 12 })];
  const textModifiers = [foregroundStyle("#ffffff")];
  if (family === "accessoryInline" || family === "accessoryRectangular") {
    return (
      <VStack modifiers={[background("#0f0f0f"), padding({ all: 8 })]}>
        <Text modifiers={textModifiers}>{chrome.next}</Text>
        <Text modifiers={textModifiers}>
          {displayEmoji} {displayTask}
        </Text>
      </VStack>
    );
  }

  if (family === "systemSmall") {
    return (
      <VStack modifiers={baseModifiers}>
        <Text modifiers={textModifiers}>{chrome.next}</Text>
        <Text modifiers={textModifiers}>{displayEmoji}</Text>
        <Text modifiers={textModifiers}>{displayTask}</Text>
        {isUrgent && <Text modifiers={textModifiers}>{chrome.urgent}</Text>}
      </VStack>
    );
  }

  return (
    <VStack modifiers={baseModifiers}>
      <Text modifiers={textModifiers}>{chrome.next}</Text>
      <Text modifiers={textModifiers}>
        {displayEmoji} {displayTask}
      </Text>
      {isUrgent && <Text modifiers={textModifiers}>{chrome.urgent}</Text>}
    </VStack>
  );
};

const Widget = createWidget("NextWidget", NextWidgetView);
export default Widget;
