import { useEffect, useRef, useState } from "react";
import type { Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { pictureWidthMm } from "../scoring/size.ts";
import { TargetFace } from "./TargetFace.tsx";
import { text } from "../language/language.ts";

interface Props {
  type: TargetType;
  view: "drift" | "heat";
  /** Group centres, oldest first, each with a line that describes it. */
  centres: { at: Shot; note: string }[];
  shots: Shot[];
}

export function AimMap({ type, view, centres, shots }: Props) {
  return view === "drift" ? <DriftMap type={type} centres={centres} /> : <HeatMap type={type} shots={shots} />;
}

function DriftMap({ type, centres: points }: { type: TargetType; centres: Props["centres"] }) {
  const [active, setActive] = useState<number | null>(null);
  const centres = points.map((p) => p.at);
  // Group centres lie close to the middle, so zoom in until they fill the view.
  const furthest = Math.max(...centres.flatMap((c) => [Math.abs(c.x), Math.abs(c.y)]));
  const width = Math.min(pictureWidthMm(type), Math.max(furthest * 2.6, type.ringDiametersMm[9] * 1.4));
  const dot = width * 0.017;
  const last = centres.length - 1;
  return (
    <>
      <svg className="target aim-map" viewBox={`${-width / 2} ${-width / 2} ${width} ${width}`} role="img" aria-label={text.analysis.driftPicture}>
        <rect x={-width / 2} y={-width / 2} width={width} height={width} fill="var(--target-paper)" />
        <TargetFace type={type} />
        <polyline
          points={centres.map((c) => `${c.x},${-c.y}`).join(" ")}
          fill="none" stroke="#8fb0ff" strokeOpacity=".55" strokeWidth={dot * 0.35} strokeLinejoin="round"
        />
        {centres.map((c, i) => (
          <circle
            key={i} cx={c.x} cy={-c.y} r={i === last ? dot * 1.6 : dot}
            fill={i === last ? "var(--gold)" : mix(i / Math.max(1, last))}
            stroke={i === active ? "#fff" : "#141f42"} strokeWidth={dot * (i === active ? 0.6 : 0.25)}
          />
        ))}
        {/* Invisible, larger circles are easier to hit with a mouse or finger. */}
        {centres.map((c, i) => (
          <circle
            key={i} cx={c.x} cy={-c.y} r={dot * 2.6} fill="transparent"
            onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}
          />
        ))}
      </svg>
      <p className="point-note" aria-live="polite">{points[active ?? last]?.note}</p>
    </>
  );
}

/** From few shots (light blue) to many (dark red). Gets steadily darker, so it also works without seeing colours. */
const COLD = [92, 150, 255];
const HOT = [168, 10, 40];

/** Pale blue for the oldest, strong blue for newer dots. */
function mix(share: number): string {
  return `color-mix(in oklab, #2f5fe0 ${Math.round(share * 100)}%, #dfe8ff)`;
}

function HeatMap({ type, shots }: { type: TargetType; shots: Shot[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = pictureWidthMm(type);

  useEffect(() => {
    const size = 160;
    const context = canvas.current!.getContext("2d")!;
    const picture = context.createImageData(size, size);
    // Every shot adds a soft hill of heat, twice as wide as its hole or more.
    const hill = Math.max(type.calibreMm, width * 0.035);
    const heat = new Float32Array(size * size);
    let hottest = 0;
    for (let i = 0; i < heat.length; i++) {
      const x = ((i % size) / size - 0.5) * width;
      const y = (0.5 - Math.floor(i / size) / size) * width;
      for (const shot of shots) {
        const distance = ((shot.x - x) ** 2 + (shot.y - y) ** 2) / (2 * hill ** 2);
        if (distance < 8) heat[i] += Math.exp(-distance);
      }
      hottest = Math.max(hottest, heat[i]);
    }
    for (let i = 0; i < heat.length; i++) {
      const share = hottest ? heat[i] / hottest : 0;
      const [r, g, b] = COLD.map((cold, c) => cold + (HOT[c] - cold) * share);
      // Invisible where nothing was hit, quickly solid where something was.
      picture.data.set([r, g, b, 245 * Math.min(1, share * 5)], i * 4);
    }
    context.putImageData(picture, 0, 0);
  }, [shots, type, width]);

  return (
    <>
      <div className="heat-map" role="img" aria-label={text.analysis.heatPicture}>
        <canvas ref={canvas} width={160} height={160} />
        {/* Only the ring lines, on top of the heat */}
        <svg viewBox={`${-width / 2} ${-width / 2} ${width} ${width}`}>
          {Object.entries(type.ringDiametersMm).map(([ring, diameter]) => (
            <circle key={ring} r={diameter / 2} fill="none" stroke="#141f42" strokeOpacity=".45" strokeWidth={width * 0.0025} />
          ))}
          <circle r={type.blackDiameterMm / 2} fill="none" stroke="#141f42" strokeWidth={width * 0.006} />
        </svg>
      </div>
      <p className="heat-scale">
        <span>{text.analysis.fewShots}</span>
        <i style={{ background: `linear-gradient(90deg, rgb(${COLD}), rgb(${HOT}))` }} />
        <span>{text.analysis.manyShots}</span>
      </p>
    </>
  );
}
