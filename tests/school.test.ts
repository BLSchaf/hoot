import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "../src/router.ts";
import { finishedLessons, finishLesson, hitOffsetMm, LESSONS } from "../src/school/lessons.ts";
import { de } from "../src/school/texts/de.ts";
import { en } from "../src/school/texts/en.ts";

test("both languages tell the same lessons", () => {
  for (const { id, rightAnswer } of LESSONS) {
    const [german, english] = [de.lesson[id], en.lesson[id]];
    assert.equal(german.points.length, english.points.length, id);
    assert.equal(german.more.length, english.more.length, id);
    assert.equal(german.quiz.answers.length, english.quiz.answers.length, id);
    assert.ok(english.quiz.answers[rightAnswer], id);
  }
  assert.equal(de.steps.length, en.steps.length);
  assert.ok(en.welcome.includes(String(LESSONS.length)) && de.welcome.includes(String(LESSONS.length)));
});

test("1 mm at the front sight is about 31 mm on the target", () => {
  assert.equal(hitOffsetMm(1), 31.25);
});

test("the address opens the overview or a lesson", () => {
  assert.deepEqual(parse("#/school"), { screen: "school", lesson: null });
  assert.deepEqual(parse("#/school/grip"), { screen: "school", lesson: "grip" });
});

test("finished lessons are remembered once, broken memory is ignored", () => {
  const stored = new Map<string, string>();
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) } });
  finishLesson("grip");
  finishLesson("grip");
  finishLesson("safety");
  assert.deepEqual(finishedLessons(), ["safety", "grip"]);
  stored.set("school", "{broken");
  assert.deepEqual(finishedLessons(), []);
});
