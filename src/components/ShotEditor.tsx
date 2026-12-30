import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { scoreShot, type Shot } from "../scoring/score.ts";
import type { TargetType } from "../scoring/targets.ts";
import { pictureWidthMm } from "../scoring/size.ts";
import { TargetFace } from "./TargetFace.tsx";

interface Props {
  type: TargetType;
  photoUrl: string | null;
  shots: Shot[];
  selected: number | null;
  onSelect: (index: number | null) => void;
  onAdd: (shot: Shot) => void;
  /** Called once when a drag starts, so that it can be undone as one step. */
  onMoveStart: () => void;
  onMove: (index: number, shot: Shot) => void;
  onDelete: (index: number) => void;
}

/** How near (in screen pixels) a finger must be to pick up a shot. */
const GRAB_DISTANCE_PX = 26;
/** Movements below this are a tap, not a drag. */
const TAP_TOLERANCE_PX = 7;
/** The shot moves slower than the finger. This makes exact placing easy. */
const DRAG_SPEED = 0.4;

export function ShotEditor(props: Props) {
  const { type, photoUrl, shots, selected } = props;
  const width = pictureWidthMm(type);
  const svg = useRef<SVGSVGElement>(null);
  const press = useRef<{
    pointerId: number; startX: number; startY: number; index: number | null; from: Shot | null; moved: boolean; onShot: boolean;
  } | null>(null);
  const [loupe, setLoupe] = useState<"left" | "right" | null>(null);

  /** Screen position in mm on the target. y points up. */
  const toMm = (event: PointerEvent): Shot => {
    const box = svg.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width - 0.5) * width,
      y: (0.5 - (event.clientY - box.top) / box.height) * width,
    };
  };
  const mmPerPixel = () => width / svg.current!.getBoundingClientRect().width;

  const onPointerDown = (event: PointerEvent) => {
    if (press.current) return; // ignore a second finger
    const at = toMm(event);
    const distances = shots.map((s) => Math.hypot(s.x - at.x, s.y - at.y));
    const nearest = distances.indexOf(Math.min(...distances));
    const isNear = shots.length > 0 && distances[nearest] < GRAB_DISTANCE_PX * mmPerPixel();
    // A drag that starts on free paper moves the selected shot. So the finger
    // never has to cover the hole.
    const index = isNear ? nearest : selected;
    if (isNear) props.onSelect(nearest);
    press.current = {
      pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
      index, from: index === null ? null : shots[index], moved: false, onShot: isNear,
    };
    svg.current!.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent) => {
    const p = press.current;
    if (!p || p.pointerId !== event.pointerId) return;
    const dx = event.clientX - p.startX;
    const dy = event.clientY - p.startY;
    if (!p.moved && Math.hypot(dx, dy) < TAP_TOLERANCE_PX) return;
    if (p.index === null || !p.from) { p.moved = true; return; }
    if (!p.moved) {
      p.moved = true;
      props.onMoveStart();
    }
    const speed = mmPerPixel() * DRAG_SPEED;
    const limit = width / 2;
    const clamp = (v: number) => Math.max(-limit, Math.min(limit, v));
    props.onMove(p.index, { x: clamp(p.from.x + dx * speed), y: clamp(p.from.y - dy * speed) });
    // Show the loupe on the side where the finger is not.
    setLoupe(toMm(event).x > 0 ? "left" : "right");
  };

  const onPointerUp = (event: PointerEvent) => {
    const p = press.current;
    if (!p || p.pointerId !== event.pointerId) return;
    press.current = null;
    setLoupe(null);
    if (event.type === "pointerup" && !p.moved && !p.onShot) props.onAdd(toMm(event));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (selected === null || !shots[selected]) return;
    const step = event.shiftKey ? 1 : 0.1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step],
    };
    if (moves[event.key]) {
      event.preventDefault();
      const [dx, dy] = moves[event.key];
      if (!event.repeat) props.onMoveStart();
      props.onMove(selected, { x: shots[selected].x + dx, y: shots[selected].y + dy });
    } else if (event.key === "Delete" || event.key === "Backspace") {
      props.onDelete(selected);
    }
  };

  const picture = (
    <>
      <rect x={-width / 2} y={-width / 2} width={width} height={width} fill="var(--target-paper)" />
      {photoUrl
        ? <image href={photoUrl} x={-width / 2} y={-width / 2} width={width} height={width} />
        : <TargetFace type={type} />}
      {shots.map((shot, i) => (
        <ShotMark key={i} shot={shot} type={type} isSelected={i === selected} onPhoto={photoUrl !== null} />
      ))}
    </>
  );
  const chosen = selected === null ? undefined : shots[selected];
  const loupeWidth = type.calibreMm * 4.5;

  return (
    <div className="shot-editor">
      <svg
        ref={svg} className="target" viewBox={`${-width / 2} ${-width / 2} ${width} ${width}`}
        tabIndex={0} role="application"
        aria-label={`Target with ${shots.length} shots. Tap to add a shot, drag to move the selected one, arrow keys for fine steps.`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={onKeyDown}
      >
        {picture}
      </svg>
      {loupe && chosen && (
        <div className={`loupe loupe-${loupe}`}>
          <svg viewBox={`${chosen.x - loupeWidth / 2} ${-chosen.y - loupeWidth / 2} ${loupeWidth} ${loupeWidth}`}>
            {picture}
          </svg>
          <strong>{scoreShot(chosen, type).decimal.toFixed(1)}</strong>
        </div>
      )}
    </div>
  );
}

function ShotMark({ shot, type, isSelected, onPhoto }: {
  shot: Shot; type: TargetType; isSelected: boolean; onPhoto: boolean;
}) {
  const radius = type.calibreMm / 2;
  const line = type.calibreMm * (isSelected ? 0.16 : 0.11);
  return (
    <g>
      {/* A dark line under the coloured one keeps it visible on any paper. */}
      <circle cx={shot.x} cy={-shot.y} r={radius} fill={onPhoto ? "none" : "var(--shot)"} stroke="#141f42" strokeOpacity=".7" strokeWidth={line * 1.9} />
      <circle
        cx={shot.x} cy={-shot.y} r={radius} fill="none" strokeWidth={line}
        stroke={isSelected ? "var(--gold)" : "#54e0ff"}
      />
      {isSelected && (
        <circle cx={shot.x} cy={-shot.y} r={radius * 1.75} fill="none" stroke="var(--gold)" strokeWidth={line * 0.7} strokeDasharray={`${radius * 0.7} ${radius * 0.5}`} />
      )}
    </g>
  );
}
