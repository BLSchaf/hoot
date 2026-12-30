/** Why a photo could not be scored. The words for it are in src/language. */
export type ScanProblem =
  | "noBlackCircle" | "noRingLines" | "wrongDiscipline" | "unreadablePicture" | "stopped";

export class ScanError extends Error {
  readonly problem: ScanProblem;

  constructor(problem: ScanProblem) {
    super(problem);
    this.problem = problem;
  }
}
