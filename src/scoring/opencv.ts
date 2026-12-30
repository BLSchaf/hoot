import opencv from "@techstark/opencv-js";

/** OpenCV loads in the background, so wait for it once before first use. */
export const cv = (await opencv) as typeof import("@techstark/opencv-js");
export type Mat = InstanceType<typeof cv.Mat>;
