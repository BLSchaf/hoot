import { useSyncExternalStore } from "react";
import type { Shot } from "../scoring/score.ts";

/** What the coach remembers on this device, apart from the trainings. */
interface Memory {
  isOn: boolean;
  hand: "right" | "left";
  /** Shots called before the target was scanned. */
  calls: { targetTypeId: string; shots: Shot[] } | null;
  /** false = the shooter said that the calls belong to another target. */
  useCalls: boolean;
}

const KEY = "coach";
const START: Memory = { isOn: true, hand: "right", calls: null, useCalls: true };
let memory = load();
const listeners = new Set<() => void>();

function load(): Memory {
  try {
    return { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return START;
  }
}

export function remember(changes: Partial<Memory>): void {
  memory = { ...memory, ...changes };
  localStorage.setItem(KEY, JSON.stringify(memory));
  listeners.forEach((listener) => listener());
}

export function useMemory(): Memory {
  return useSyncExternalStore(
    (changed) => {
      listeners.add(changed);
      return () => listeners.delete(changed);
    },
    () => memory,
  );
}

export function calledShots(from: Memory, targetTypeId: string): Shot[] {
  return from.isOn && from.calls?.targetTypeId === targetTypeId ? from.calls.shots : [];
}

/** The called shots for a new target. After saving they must be forgotten. */
export function callsForTarget(targetTypeId: string): { calls?: Shot[] } {
  const shots = calledShots(memory, targetTypeId);
  return shots.length > 0 && memory.useCalls ? { calls: shots } : {};
}

export function forgetCalls(): void {
  remember({ calls: null, useCalls: true });
}
