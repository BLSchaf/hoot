import type { Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { ringStepMm, type Pattern } from "./detect.ts";

/**
 * Which picture on the target can have which cause, and which exercise tests
 * it. The words for all of this are in texts/. Written down for right-handed
 * shooters, casesFor() mirrors it for left-handed ones.
 */
export type CauseId =
  | "thumb" | "sightSide" | "fingertip" | "fingerDeep" | "fingerOnGrip" | "gripSqueeze" | "jerk" | "wristLoose"
  | "cant" | "heel" | "pullBack" | "elbow" | "sightHigh" | "sightLow" | "followThrough" | "breathing" | "tired"
  | "stance" | "gripChanges" | "lateShot" | "sights" | "zeroPosition"
  | "cheek" | "eyeCentre" | "rifleTrigger" | "shoulderSway" | "hipTwist";

export type ExerciseId =
  | "coin" | "fingerTest" | "whiteTarget" | "followThrough" | "frontSight" | "zeroPosition" | "regrip" | "hold"
  | "lower" | "breathing" | "callShots";

export type SourceId = keyof typeof SOURCES;

/** What the tips are based on. The titles are names, so they are not translated. */
export const SOURCES = {
  lueneburg: { title: "PSSV Lüneburg: Sportliches Pistolenschießen", url: "https://pssv-lueneburg.de/wp-content/uploads/bsk-pdf-manager/2022/11/sportliches-pistolenschiessen.pdf" },
  canada: { title: "TargetShooting Canada: Pistol Group Analysis", url: "https://georgia4h.org/wp-content/uploads/2018/05/grp-analysis.pdf" },
  konrad: { title: "Jochen Konrad: Technik Luftgewehrschießen", url: "https://meisterschuetzen.org/file-download/17316" },
  georgi: { title: "Technik-Leitbild Luftpistole/Sportpistole (2024)", url: "https://meisterschuetzen.org/file-download/16048" },
  solodovnikov: { title: "Solodovnikov: Basics in 10m Air Pistol", url: "https://www.asia-shooting.org/wp-content/uploads/2023/03/1.-sport-pistol-shooting-basics-AP-4.pdf" },
  oesb: { title: "Österreichischer Schützenbund: Ausbildungskonzept (2020)", url: "https://www.zielsport.at/fileadmin/Verband/Regeln-Statuten/OeSB-Ausbildungskonzept.pdf" },
  masud: { title: "Coach Masud: Trigger Isolation Drills (2026)", url: "https://pistolcoachmasud.blogspot.com/2026/05/airpistol-trigger-isolation-drills.html" },
  fingerRifle: { title: "AccurateShooter: Finger Position on the Trigger (2017)", url: "https://bulletin.accurateshooter.com/2017/01/shooting-skills-proper-finger-positioning-on-trigger/" },
  ssusa: { title: "Shooting Sports USA: Calling Your Shots (2021)", url: "https://www.ssusa.org/articles/2021/10/18/accurately-calling-your-shots" },
  aeply: { title: "Jan-Erik Aeply, Landestrainer im BSSB (Bayern): Technik-Leitbild (2005)", url: "http://www.sg-niederndorf.at/wp-content/uploads/2017/01/Technik_Leitbild_Praez_15_02_05.pdf" },
  gauNab: { title: "Gau NAB: Trainingsheft Pistole", url: "https://www.gau-nab.de/(S(nnr022z0zpu5k1bdvgrlfsjs))/c/infos/Dokumente/Schulungsunterlagen/Pistole/Trainingsheft/TraiHeft.pdf" },
  llzbw: { title: "Landesleistungszentrum Baden-Württemberg: Technikelement Atmung", url: "https://llzbw.de/wp-content/uploads/downloads/2014/01/Atmung.pdf" },
  gemsberg: { title: "SV Ghemgesberg: Trainingsprogramm Luftpistole (2020)", url: "https://ghemgesberg.de/wp-content/uploads/2020/09/Training-LP_2020.pdf" },
  aydin: { title: "Aydın et al. (2026), air pistol", url: "https://doi.org/10.1186/s13102-026-01715-8" },
  meta2024: { title: "Sundaram et al. (2024), 22 studies", url: "https://doi.org/10.1177/17479541241245356" },
  laaksonen: { title: "Laaksonen et al. (2011), biathlon", url: "https://doi.org/10.1080/16506073.2011.616217" },
  goonetilleke: { title: "Goonetilleke et al. (2009), pistol", url: "https://doi.org/10.1016/j.apergo.2008.09.005" },
  gorgulu: { title: "Gorgulu (2019), air pistol", url: "https://doi.org/10.3390/jfmk4020020" },
} as const;

export const EXERCISES: Record<ExerciseId, SourceId[]> = {
  coin: ["masud", "meta2024"],
  fingerTest: ["georgi", "konrad", "fingerRifle"],
  whiteTarget: ["oesb", "gemsberg"],
  followThrough: ["gauNab", "aeply", "konrad"],
  frontSight: ["solodovnikov", "meta2024"],
  zeroPosition: ["konrad", "lueneburg"],
  regrip: ["konrad", "canada"],
  hold: ["oesb", "laaksonen", "meta2024"],
  lower: ["aeply", "solodovnikov", "goonetilleke"],
  breathing: ["aeply", "gauNab", "llzbw", "aydin"],
  callShots: ["gauNab", "gemsberg", "ssusa"],
};
export const EXERCISE_IDS = Object.keys(EXERCISES) as ExerciseId[];

export interface Case {
  causes: CauseId[];
  exercises: ExerciseId[];
}

const PISTOL: Record<Pattern, Case> = {
  right: { causes: ["thumb", "sightSide", "fingertip"], exercises: ["coin", "fingerTest"] },
  left: { causes: ["fingerDeep", "fingerOnGrip", "gripSqueeze", "sightSide"], exercises: ["coin", "fingerTest"] },
  high: { causes: ["sightHigh", "heel", "pullBack"], exercises: ["frontSight", "coin"] },
  low: { causes: ["followThrough", "sightLow"], exercises: ["followThrough", "frontSight"] },
  lowLeft: { causes: ["jerk", "cant"], exercises: ["whiteTarget", "coin"] },
  lowRight: { causes: ["jerk", "wristLoose"], exercises: ["whiteTarget", "coin"] },
  highRight: { causes: ["wristLoose", "heel", "thumb"], exercises: ["regrip", "coin"] },
  highLeft: { causes: ["pullBack", "elbow"], exercises: ["followThrough", "hold"] },
  tightOff: { causes: ["sights", "zeroPosition"], exercises: ["zeroPosition"] },
  vertical: { causes: ["breathing", "tired"], exercises: ["breathing", "lower", "hold"] },
  horizontal: { causes: ["stance", "gripChanges"], exercises: ["zeroPosition", "regrip"] },
  rising: { causes: ["wristLoose", "jerk"], exercises: ["coin", "regrip"] },
  falling: { causes: ["wristLoose", "elbow"], exercises: ["hold", "regrip"] },
  spread: { causes: ["lateShot", "jerk", "gripChanges"], exercises: ["whiteTarget", "lower"] },
};

const RIFLE_OFFSET: Case = { causes: ["zeroPosition", "sights", "rifleTrigger"], exercises: ["zeroPosition", "coin"] };
const RIFLE: Record<Pattern, Case> = {
  right: { causes: ["cheek", "zeroPosition", "rifleTrigger"], exercises: ["zeroPosition", "coin"] },
  left: RIFLE_OFFSET, highLeft: RIFLE_OFFSET, lowRight: RIFLE_OFFSET, highRight: RIFLE_OFFSET, lowLeft: RIFLE_OFFSET,
  high: { causes: ["zeroPosition", "sights", "breathing"], exercises: ["zeroPosition", "lower"] },
  low: { causes: ["zeroPosition", "followThrough", "sights"], exercises: ["zeroPosition", "followThrough"] },
  tightOff: { causes: ["sights", "zeroPosition"], exercises: ["zeroPosition"] },
  vertical: { causes: ["zeroPosition", "breathing"], exercises: ["zeroPosition", "breathing"] },
  horizontal: { causes: ["eyeCentre", "zeroPosition"], exercises: ["frontSight", "zeroPosition"] },
  rising: { causes: ["hipTwist"], exercises: ["zeroPosition", "hold"] },
  falling: { causes: ["shoulderSway"], exercises: ["zeroPosition", "hold"] },
  spread: { causes: ["eyeCentre", "rifleTrigger", "lateShot"], exercises: ["whiteTarget", "lower"] },
};

const MIRRORED: Partial<Record<Pattern, Pattern>> = {
  right: "left", left: "right", highRight: "highLeft", highLeft: "highRight",
  lowRight: "lowLeft", lowLeft: "lowRight", rising: "falling", falling: "rising",
};

export const isRifle = (type: TargetType) => type.id.includes("rifle");

export function caseFor(pattern: Pattern, type: TargetType, hand: "right" | "left"): Case {
  const seenByRightHander = hand === "left" ? (MIRRORED[pattern] ?? pattern) : pattern;
  return (isRifle(type) ? RIFLE : PISTOL)[seenByRightHander];
}

export const sourcesFor = (type: TargetType): SourceId[] => (isRifle(type) ? ["konrad"] : ["lueneburg", "canada"]);

/** All pictures, in the order in which the notebook shows them. */
export const PATTERNS: Pattern[] = [
  "right", "left", "high", "low", "highRight", "highLeft", "lowRight", "lowLeft",
  "tightOff", "horizontal", "vertical", "rising", "falling", "spread",
];

/** A round group of ten invented shots, in units of one ring. */
const ROUND: [number, number][] = [
  [0, 0.1], [0.9, 0.3], [-0.8, 0.5], [0.3, -0.9], [-0.5, -0.7], [0.6, 1.1], [-1.2, -0.2], [1.3, -0.4], [-0.1, 1.4], [0.1, -1.6],
];

/** Moves and stretches the group so that it shows the pattern. */
export function exampleShots(pattern: Pattern, type: TargetType): Shot[] {
  const step = ringStepMm(type);
  const place: Partial<Record<Pattern, [number, number]>> = {
    right: [2.1, 0], left: [-2.1, 0], high: [0, 2.1], low: [0, -2.1], tightOff: [2.4, 1.6],
    highRight: [1.5, 1.5], highLeft: [-1.5, 1.5], lowRight: [1.5, -1.5], lowLeft: [-1.5, -1.5],
  };
  const angles: Partial<Record<Pattern, number>> = { horizontal: 0, rising: 45, vertical: 90, falling: 135 };
  const [moveX, moveY] = place[pattern] ?? [0, 0];
  const size = pattern === "tightOff" ? 0.4 : pattern === "spread" ? 2.3 : 1.5;
  const angle = angles[pattern];
  return ROUND.map(([x, y]) => {
    if (angle === undefined) return { x: (x * size + moveX) * step, y: (y * size + moveY) * step };
    const [long, short] = [x * 2.6, y * 0.45];
    const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
    return { x: (long * cos - short * sin) * step, y: (long * sin + short * cos) * step };
  });
}
