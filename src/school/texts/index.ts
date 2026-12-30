import { currentLanguage } from "../../language/language.ts";
import { de } from "./de.ts";
import { en } from "./en.ts";

/** The texts of the shooting school in the current language of the app. */
export const schoolText = () => (currentLanguage() === "de" ? de : en);
