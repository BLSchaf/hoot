import type { Shot } from "../scoring/score.ts";

export interface ScanRequest {
  picture: ImageData;
  targetTypeId: string;
}

export interface ScanResult {
  shots: Shot[];
  /** The straightened target. */
  photo: Blob;
}

export type ScanAnswer =
  | { ok: true; ready: true }
  | ({ ok: true; ready?: undefined } & ScanResult)
  | { ok: false; reason: string };

/** Bigger photos do not improve the result, they only take longer. */
const LONGEST_SIDE_PX = 2000;

/** Finds the shots on a photo. Throws if there is no target on it. */
export async function scanPhoto(file: Blob, targetTypeId: string): Promise<ScanResult> {
  const picture = await readPicture(file);
  const worker = await startWorker();
  // One photo, one worker: this frees all of OpenCV's memory afterwards.
  try {
    return await new Promise<ScanResult>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<ScanAnswer>) => {
        if (!data.ok) reject(new Error(data.reason));
        else if (!data.ready) resolve(data);
      };
      worker.onerror = () => reject(new Error("The analysis stopped unexpectedly."));
      worker.postMessage({ picture, targetTypeId } satisfies ScanRequest);
    });
  } finally {
    worker.terminate();
  }
}

function startWorker(): Promise<Worker> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = () => resolve(worker); // the "ready" message
    worker.onerror = () => reject(new Error("The analysis could not be started."));
  });
}

async function readPicture(file: Blob): Promise<ImageData> {
  // "from-image" respects how the phone was held.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("This picture format cannot be read. Please use a JPEG or PNG.");
  });
  const scale = Math.min(1, LONGEST_SIDE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** Turns the photo and the shots a quarter to the right. */
export async function rotateQuarter(scan: ScanResult): Promise<ScanResult> {
  const bitmap = await createImageBitmap(scan.photo);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.height;
  canvas.height = bitmap.width;
  const context = canvas.getContext("2d")!;
  context.translate(canvas.width, 0);
  context.rotate(Math.PI / 2);
  context.drawImage(bitmap, 0, 0);
  const photo = await new Promise<Blob>((resolve) =>
    canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.9),
  );
  return { photo, shots: scan.shots.map(({ x, y }) => ({ x: y, y: -x })) };
}

/** Photos that were chosen but not checked yet. */
let waiting: File[] = [];
export const photoQueue = {
  set: (files: File[]) => { waiting = files; },
  next: () => waiting.shift() ?? null,
  length: () => waiting.length,
};
