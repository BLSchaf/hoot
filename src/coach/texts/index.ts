import { currentLanguage } from "../../language/language.ts";
import { de } from "./de.ts";
import { en } from "./en.ts";

/** The coach's texts in the current language of the app. */
export const coachText = () => (currentLanguage() === "de" ? de : en);
