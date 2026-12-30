/**
 * A homography is a 3x3 matrix that describes how a flat sheet looks when it is
 * photographed at an angle. We use it to convert photo pixels to millimetres.
 * Stored row by row as 9 numbers.
 */
export type Homography = number[];

export interface Point {
  x: number;
  y: number;
}

export function applyHomography(h: Homography, p: Point): Point {
  const w = h[6] * p.x + h[7] * p.y + h[8];
  return {
    x: (h[0] * p.x + h[1] * p.y + h[2]) / w,
    y: (h[3] * p.x + h[4] * p.y + h[5]) / w,
  };
}

/** Result: first apply `b`, then `a`. */
export function multiply(a: Homography, b: Homography): Homography {
  const result: number[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      result.push(a[row * 3] * b[col] + a[row * 3 + 1] * b[col + 3] + a[row * 3 + 2] * b[col + 6]);
    }
  }
  return result;
}

export function rotation(radians: number): Homography {
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}

/** A point that should lie on a circle with this radius around the centre. */
export interface CirclePoint extends Point {
  radius: number;
}

/**
 * Finds the small correction that puts all points on their circles.
 * This is a least-squares fit (Gauss-Newton): start with "no correction" and
 * improve the 8 numbers of the homography step by step.
 */
export function fitCircles(points: CirclePoint[]): Homography {
  let h: Homography = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const size = Math.max(...points.map((p) => p.radius));
  // Sensible step sizes for: stretch, stretch, shift (twice) and perspective.
  const scale = [
    0.01, 0.01, 0.01 * size,
    0.01, 0.01, 0.01 * size,
    0.01 / size, 0.01 / size,
  ];

  for (let iteration = 0; iteration < 10; iteration++) {
    const normal = Array.from({ length: 8 }, () => new Array<number>(9).fill(0));

    for (const point of points) {
      const error = radiusError(h, point);
      // Points that are far off are probably holes or digits: trust them less.
      const weight = 1 / (1 + (error / (0.005 * size)) ** 2);
      const slope = scale.map((step, i) => {
        const moved = [...h];
        moved[i] += step * 1e-3;
        return (radiusError(moved, point) - error) / 1e-3;
      });
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) normal[r][c] += weight * slope[r] * slope[c];
        normal[r][8] -= weight * slope[r] * error;
      }
    }
    // Circles look the same when rotated, so rotation is undefined here.
    // This small damping keeps the solution from rotating at random.
    for (let i = 0; i < 8; i++) normal[i][i] += points.length * 1e-6 * size ** 2 * 1e-4;

    const change = solve(normal);
    h = h.map((value, i) => (i < 8 ? value + change[i] * scale[i] : value));
  }
  return h;
}

export function radiusError(h: Homography, point: CirclePoint): number {
  const p = applyHomography(h, point);
  return Math.hypot(p.x, p.y) - point.radius;
}

/** Solves a system of linear equations (Gaussian elimination). */
function solve(rows: number[][]): number[] {
  const n = rows.length;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    }
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = rows[r][col] / rows[col][col];
      for (let c = col; c <= n; c++) rows[r][c] -= factor * rows[col][c];
    }
  }
  return rows.map((row, i) => row[n] / row[i]);
}
