import type { Mat } from "./opencv.ts";
import type { TargetType } from "./targets.ts";
import { straightenTarget, type StraightTarget } from "./straighten.ts";
import { findHoles, type FoundHole } from "./findHoles.ts";

export interface Analysis {
  straight: StraightTarget;
  mask: Mat;
  holes: FoundHole[];
}

/** The whole way from a photo to shot positions. */
export function analysePhoto(photo: Mat, target: TargetType): Analysis {
  const straight = straightenTarget(photo, target);
  return { straight, ...findHoles(straight, target) };
}
