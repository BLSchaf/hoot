import { en, type Texts } from "./en.ts";
import { de } from "./de.ts";

export type Language = "en" | "de";

const ALL: Record<Language, { texts: Texts; locale: string }> = {
  en: { texts: en, locale: "en-GB" },
  de: { texts: de, locale: "de-DE" },
};

/** Every text of the app in the current language, e.g. text.home.trainings. */
export let text: Texts = en;
/** Tells the browser how to write dates, e.g. "de-DE". */
export let locale = ALL.en.locale;
let current: Language = "en";
const listeners = new Set<() => void>();

export const currentLanguage = () => current;

/** Changes the texts without remembering the choice. */
export function showLanguage(language: Language): void {
  current = language;
  ({ texts: text, locale } = ALL[language]);
  if (typeof document !== "undefined") document.documentElement.lang = language;
  listeners.forEach((listener) => listener());
}

/** The user picked a language in the settings. */
export function chooseLanguage(language: Language): void {
  localStorage.setItem("language", language);
  showLanguage(language);
}

/** Calls the listener after every change. Returns a function that stops it. */
export function onLanguageChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 8.5 in English, 8,5 in German. */
export function formatNumber(value: number, digits: number): string {
  const number = value.toFixed(digits);
  return current === "de" ? number.replace(".", ",") : number;
}

/** The earlier choice, otherwise the language of the phone. */
function preferredLanguage(): Language {
  if (typeof document === "undefined") return "en"; // automatic tests
  const chosen = localStorage.getItem("language");
  if (chosen === "en" || chosen === "de") return chosen;
  return navigator.language.toLowerCase().startsWith("de") ? "de" : "en";
}

showLanguage(preferredLanguage());
