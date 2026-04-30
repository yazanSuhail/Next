import { EN_PHRASE_TEMPLATES } from "./motivationPhrases.en";
import { PT_BR_PHRASE_TEMPLATES } from "./motivationPhrases.pt-BR";

export function getMotivationPhraseTemplates(
  locale: string,
): readonly string[] {
  return locale === "pt-BR" ? PT_BR_PHRASE_TEMPLATES : EN_PHRASE_TEMPLATES;
}

export function buildMotivationPhrases(
  displayName: string,
  customLines: string[] | null,
  locale: string,
  defaultDisplayName: string,
): string[] {
  const name = displayName.trim() || defaultDisplayName;
  const lines =
    customLines && customLines.length > 0
      ? customLines
      : [...getMotivationPhraseTemplates(locale)];
  return lines.map((line) => line.split("{name}").join(name));
}

export const MOTIVATION_PHRASE_TEMPLATES = EN_PHRASE_TEMPLATES;
