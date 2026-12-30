import type { TargetType } from "./targets.ts";

/** How much paper the straightened picture shows, a bit more than ring 1. */
export function pictureWidthMm(target: TargetType): number {
  return target.ringDiametersMm[1] * 1.077;
}
