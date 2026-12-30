import test from "node:test";
import assert from "node:assert/strict";
import { formatNumber, showLanguage, text } from "../src/language/language.ts";
import { describeOffset } from "../src/stats/stats.ts";
import { formatDay } from "../src/stats/filter.ts";
import { en } from "../src/language/en.ts";
import { de } from "../src/language/de.ts";

// TypeScript already makes sure that no German text is missing.

test("numbers, dates and directions follow the language", () => {
  showLanguage("de");
  assert.equal(formatNumber(8.25, 1), "8,3");
  assert.equal(describeOffset({ x: 6.04, y: -3 }, 1), "6,0 mm rechts, 3,0 mm tief");
  assert.equal(formatDay("2026-10-05"), "5. Okt.");
  showLanguage("en");
  assert.equal(formatNumber(8.25, 1), "8.3");
  assert.equal(formatDay("2026-10-05"), "5 Oct");
});

test("singular and plural", () => {
  assert.equal(en.common.targets(1), "1 target");
  assert.equal(de.common.targets(2), "2 Scheiben");
  assert.equal(de.editor.saveWithMisses(1), "Mit 1 Fehlschuss speichern");
  assert.equal(text, en);
});
