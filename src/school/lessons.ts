/**
 * Hoot's shooting school: which lessons there are and what they are based on.
 * The words are in texts/, the drawings in pictures.tsx.
 */
export const LESSONS = [
  { id: "safety", rightAnswer: 1, sources: ["dsb", "lueneburg"] },
  { id: "target", rightAnswer: 0, sources: ["dsb"] },
  { id: "stance", rightAnswer: 2, sources: ["aeply", "gauNab", "georgi"] },
  { id: "grip", rightAnswer: 0, sources: ["gauNab", "georgi"] },
  { id: "zero", rightAnswer: 1, sources: ["aeply", "gauNab"] },
  { id: "sights", rightAnswer: 2, sources: ["gauNab"] },
  { id: "hold", rightAnswer: 1, sources: ["gauNab", "lueneburg"] },
  { id: "breathing", rightAnswer: 0, sources: ["aeply", "gauNab", "llzbw"] },
  { id: "trigger", rightAnswer: 2, sources: ["gauNab", "georgi", "lueneburg"] },
  { id: "follow", rightAnswer: 1, sources: ["gauNab", "aeply"] },
  { id: "lower", rightAnswer: 0, sources: ["gauNab", "lueneburg"] },
  { id: "read", rightAnswer: 2, sources: ["gauNab"] },
  { id: "start", rightAnswer: 1, sources: ["gauNab", "gemsberg"] },
] as const satisfies { id: string; rightAnswer: number; sources: SourceId[] }[];

export type LessonId = (typeof LESSONS)[number]["id"];
export type SourceId = keyof typeof SOURCES;

/** The titles are names, so they are not translated. */
export const SOURCES = {
  dsb: { title: "Deutscher Schützenbund: Sportordnung und Schießstandordnung (2025)", url: "https://www.gau-anb.de/wp-content/uploads/2025/08/dsb_ordnung.pdf" },
  aeply: { title: "Jan-Erik Aeply, Landestrainer im BSSB (Bayern): Technik-Leitbild (2005)", url: "http://www.sg-niederndorf.at/wp-content/uploads/2017/01/Technik_Leitbild_Praez_15_02_05.pdf" },
  gauNab: { title: "Gau NAB: Trainingsheft Pistole", url: "https://www.gau-nab.de/(S(nnr022z0zpu5k1bdvgrlfsjs))/c/infos/Dokumente/Schulungsunterlagen/Pistole/Trainingsheft/TraiHeft.pdf" },
  georgi: { title: "Technik-Leitbild Luftpistole/Sportpistole (2024)", url: "https://meisterschuetzen.org/file-download/16048" },
  lueneburg: { title: "PSSV Lüneburg: Sportliches Pistolenschießen", url: "https://pssv-lueneburg.de/wp-content/uploads/bsk-pdf-manager/2022/11/sportliches-pistolenschiessen.pdf" },
  llzbw: { title: "Landesleistungszentrum Baden-Württemberg: Technikelement Atmung", url: "https://llzbw.de/wp-content/uploads/downloads/2014/01/Atmung.pdf" },
  gemsberg: { title: "SV Ghemgesberg: Trainingsprogramm Luftpistole (2020)", url: "https://ghemgesberg.de/wp-content/uploads/2020/09/Training-LP_2020.pdf" },
} as const;

/** How far the hit moves if the front sight is off by some mm: 10 m distance, 320 mm between the sights. */
export const hitOffsetMm = (frontSightOffsetMm: number) => (frontSightOffsetMm * 10_000) / 320;

const KEY = "school";

/** The finished lessons are remembered on this device. */
export function finishedLessons(): LessonId[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(stored) ? LESSONS.map((l) => l.id).filter((id) => stored.includes(id)) : [];
  } catch {
    return [];
  }
}

export function finishLesson(id: LessonId): void {
  localStorage.setItem(KEY, JSON.stringify([...new Set([...finishedLessons(), id])]));
}
