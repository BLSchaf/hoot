import type { Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { pictureWidthMm } from "../scoring/size.ts";
import { centreOf } from "../stats/stats.ts";
import { TargetFace } from "./TargetFace.tsx";

interface Props {
  type: TargetType;
  shots: Shot[];
  /** Marks the middle of the group. */
  showCentre?: boolean;
  label: string;
}

/** A drawn target with shots, just for looking at. */
export function ShotsPicture({ type, shots, showCentre = false, label }: Props) {
  const width = pictureWidthMm(type);
  const centre = centreOf(shots);
  const arm = width * 0.028;
  return (
    <svg className="target" viewBox={`${-width / 2} ${-width / 2} ${width} ${width}`} role="img" aria-label={label}>
      <rect x={-width / 2} y={-width / 2} width={width} height={width} fill="var(--target-paper)" />
      <TargetFace type={type} />
      {shots.map((shot, i) => (
        <circle
          key={i} cx={shot.x} cy={-shot.y} r={type.calibreMm / 2}
          fill="var(--shot)" fillOpacity={shots.length > 40 ? 0.55 : 0.9} stroke="#fff" strokeWidth={type.calibreMm * 0.08}
        />
      ))}
      {showCentre && shots.length > 1 && (
        <g transform={`translate(${centre.x} ${-centre.y})`} strokeLinecap="round">
          <path d={`M${-arm} 0 H${arm} M0 ${-arm} V${arm}`} stroke="#141f42" strokeWidth={width * 0.013} />
          <path d={`M${-arm} 0 H${arm} M0 ${-arm} V${arm}`} stroke="var(--gold)" strokeWidth={width * 0.007} />
        </g>
      )}
    </svg>
  );
}
