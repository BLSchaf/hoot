/**
 * Runs the scoring in the background, so the app stays responsive while it
 * searches for holes (about one to three seconds).
 */
import { cv } from "../scoring/opencv.ts";
import { analysePhoto } from "../scoring/analyse.ts";
import { targetTypeById } from "../scoring/targets.ts";
import { ScanError } from "../scoring/problem.ts";
import type { ScanRequest, ScanAnswer } from "./scan.ts";

const answer = (message: ScanAnswer) => postMessage(message);

onmessage = async ({ data }: MessageEvent<ScanRequest>) => {
  try {
    const { width, height } = data.picture;
    const photo = new cv.Mat(height, width, cv.CV_8UC4);
    photo.data.set(data.picture.data);

    const { straight, mask, holes } = analysePhoto(photo, targetTypeById(data.targetTypeId));

    const size = straight.sizePx;
    const canvas = new OffscreenCanvas(size, size);
    const pixels = new ImageData(new Uint8ClampedArray(straight.image.data), size, size);
    canvas.getContext("2d")!.putImageData(pixels, 0, 0);
    const straightPhoto = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 });

    photo.delete();
    mask.delete();
    straight.image.delete();
    answer({ ok: true, shots: holes.map(({ x, y }) => ({ x, y })), photo: straightPhoto });
  } catch (error) {
    if (!(error instanceof ScanError)) console.error(error);
    answer({ ok: false, problem: error instanceof ScanError ? error.problem : "stopped" });
  }
};

// Tells the app that OpenCV is loaded and messages will be received.
answer({ ok: true, ready: true });
