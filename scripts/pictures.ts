import { readFileSync, writeFileSync } from "node:fs";
import jpeg from "jpeg-js";
import { cv, type Mat } from "../src/scoring/opencv.ts";

/** Reading and writing pictures on the PC. In the app the browser does this. */
export function readPhoto(path: string): Mat {
  const { data, width, height } = jpeg.decode(readFileSync(path), { maxMemoryUsageInMB: 2048 });
  const photo = new cv.Mat(height, width, cv.CV_8UC4);
  photo.data.set(data);
  return photo;
}

export function savePicture(picture: Mat, path: string): void {
  const rgba = new cv.Mat();
  if (picture.channels() === 1) cv.cvtColor(picture, rgba, cv.COLOR_GRAY2RGBA);
  else picture.copyTo(rgba);
  const encoded = jpeg.encode({ data: rgba.data, width: rgba.cols, height: rgba.rows }, 92);
  writeFileSync(path, encoded.data);
  rgba.delete();
}
