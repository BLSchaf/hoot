/**
 * Descriptions of the paper targets. All sizes are in millimetres and come from
 * the ISSF technical rules, chapter 6.3.4, and the DSB rulebook, chapter 0.20.
 * A new discipline is a new entry here, not new scoring code. Its name belongs
 * into the files in src/language.
 */
export type TargetId = "air-pistol-10m" | "air-rifle-10m" | "rifle-50m" | "rifle-100m" | "pistol-25-50m";

export interface TargetType {
  id: TargetId;
  /** Diameter of the pellet or bullet. */
  calibreMm: number;
  /** Outer diameter of each ring, e.g. ringDiametersMm[10] is the 10. */
  ringDiametersMm: Record<number, number>;
  blackDiameterMm: number;
  /** Diameter of the small circle printed inside the 10. 0 = none. */
  printedInnerTenMm: number;
  /** A shot whose centre is at most this far from the middle is an inner ten. */
  innerTenReachMm: number;
  /** Rings whose value is printed on the paper (used to find "up"). */
  numberedRings: number[];
}

/** On all these targets the distance between two rings is always the same. */
function evenRings(tenDiameter: number, diameterStep: number): Record<number, number> {
  const rings: Record<number, number> = {};
  for (let ring = 10; ring >= 1; ring--) rings[ring] = tenDiameter + (10 - ring) * diameterStep;
  return rings;
}

export const AIR_PISTOL_10M: TargetType = {
  id: "air-pistol-10m",
  calibreMm: 4.5,
  ringDiametersMm: evenRings(11.5, 16),
  blackDiameterMm: 59.5,
  printedInnerTenMm: 5,
  innerTenReachMm: 4.75, // the hole touches the inner circle: 2.5 + 2.25
  numberedRings: [1, 2, 3, 4, 5, 6, 7, 8],
};

export const AIR_RIFLE_10M: TargetType = {
  id: "air-rifle-10m",
  calibreMm: 4.5,
  ringDiametersMm: evenRings(0.5, 5),
  blackDiameterMm: 30.5,
  printedInnerTenMm: 0,
  innerTenReachMm: 2, // the white dot is completely gone: 2.25 - 0.25
  numberedRings: [1, 2, 3, 4, 5, 6, 7, 8],
};

export const RIFLE_50M: TargetType = {
  id: "rifle-50m",
  calibreMm: 5.6,
  ringDiametersMm: evenRings(10.4, 16),
  blackDiameterMm: 112.4,
  printedInnerTenMm: 5,
  innerTenReachMm: 5.3,
  numberedRings: [1, 2, 3, 4, 5, 6, 7, 8],
};

export const PISTOL_25_50M: TargetType = {
  id: "pistol-25-50m",
  calibreMm: 5.6,
  ringDiametersMm: evenRings(50, 50),
  blackDiameterMm: 200,
  printedInnerTenMm: 25,
  innerTenReachMm: 15.3,
  numberedRings: [1, 2, 3, 4, 5, 6, 7, 8, 9],
};

/** Same paper as the pistol target (DSB rulebook, target number 4). */
export const RIFLE_100M: TargetType = {
  ...PISTOL_25_50M,
  id: "rifle-100m",
};

export const TARGET_TYPES = [
  AIR_PISTOL_10M, AIR_RIFLE_10M, RIFLE_50M, RIFLE_100M, PISTOL_25_50M,
];

export function targetTypeById(id: string): TargetType {
  return TARGET_TYPES.find((type) => type.id === id) ?? AIR_PISTOL_10M;
}
