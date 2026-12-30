import type { TargetType } from "./targets.ts";

/** A shot position in mm from the target centre. x: right, y: up. */
export interface Shot {
  x: number;
  y: number;
}

export interface ShotScore {
  ring: number;
  decimal: number;
  innerTen: boolean;
  /** How far the hole is from the nearest ring line. Small = check by eye. */
  distanceToLineMm: number;
}

/**
 * A shot counts for the higher ring as soon as its hole touches the ring line.
 * So we compare the ring with the hole edge nearest to the centre.
 */
export function scoreShot(shot: Shot, target: TargetType): ShotScore {
  const holeRadius = target.calibreMm / 2;
  const innerEdge = Math.hypot(shot.x, shot.y) - holeRadius;

  const ringRadius = (ring: number) => target.ringDiametersMm[ring] / 2;
  const rings = Object.keys(target.ringDiametersMm).map(Number);

  const touched = rings.filter((ring) => innerEdge <= ringRadius(ring));
  const ring = touched.length > 0 ? Math.max(...touched) : 0;

  return {
    ring,
    decimal: decimalScore(innerEdge, ring, ringRadius, holeRadius),
    innerTen: Math.hypot(shot.x, shot.y) <= target.innerTenReachMm,
    distanceToLineMm: Math.min(...rings.map((r) => Math.abs(innerEdge - ringRadius(r)))),
  };
}

/** Each full ring is divided into ten equal steps: 9.0, 9.1 ... 9.9. */
function decimalScore(
  innerEdge: number,
  ring: number,
  ringRadius: (ring: number) => number,
  holeRadius: number,
): number {
  if (ring === 0) return 0;
  const outer = ringRadius(ring);
  // The 10 has no next ring: its zone ends where the hole sits dead centre.
  const inner = ring === 10 ? -holeRadius : ringRadius(ring + 1);
  const tenths = Math.floor(((outer - innerEdge) / (outer - inner)) * 10);
  return ring + Math.min(tenths, 9) / 10;
}
