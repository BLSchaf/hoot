import type { TargetType } from "../scoring/targets.ts";

/** The printed target, drawn in millimetres. The centre is at 0, 0. */
export function TargetFace({ type }: { type: TargetType }) {
  const ringStep = (type.ringDiametersMm[1] - type.ringDiametersMm[2]) / 2;
  const blackRadius = type.blackDiameterMm / 2;
  const isOnBlack = (radius: number) => radius <= blackRadius + 0.01;
  const line = ringStep * 0.035;

  return (
    <g className="target-face">
      <circle r={blackRadius} fill="var(--target-black)" />
      {Object.entries(type.ringDiametersMm).map(([ring, diameter]) => (
        <circle
          key={ring} r={diameter / 2} fill="none" strokeWidth={line}
          stroke={isOnBlack(diameter / 2) ? "var(--target-white-line)" : "var(--target-black-line)"}
        />
      ))}
      {type.printedInnerTenMm > 0 && (
        <circle r={type.printedInnerTenMm / 2} fill="none" strokeWidth={line} stroke="var(--target-white-line)" />
      )}
      {type.numberedRings.map((ring) => {
        const radius = type.ringDiametersMm[ring] / 2 - ringStep / 2;
        const colour = isOnBlack(radius) ? "var(--target-white-line)" : "var(--target-black-line)";
        return [[0, -radius], [0, radius], [-radius, 0], [radius, 0]].map(([x, y], i) => (
          <text
            key={`${ring}-${i}`} x={x} y={y} fontSize={ringStep * 0.38} fill={colour}
            textAnchor="middle" dominantBaseline="central"
          >
            {ring}
          </text>
        ));
      })}
    </g>
  );
}
