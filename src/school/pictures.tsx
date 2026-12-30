import { useState, type ReactNode } from "react";
import { AIR_PISTOL_10M } from "../scoring/targets.ts";
import { ShotsPicture } from "../components/ShotsPicture.tsx";
import { TargetFace } from "../components/TargetFace.tsx";
import { Icon } from "../components/Icon.tsx";
import { describeOffset } from "../stats/stats.ts";
import { hitOffsetMm, type LessonId } from "./lessons.ts";
import { schoolText } from "./texts/index.ts";

/** The drawing at the top of a lesson. */
export function LessonPicture({ id }: { id: LessonId }) {
  if (id === "sights") return <SightsGame />;
  const words = schoolText().pictures;
  const label = words.describe[id];
  if (id === "target") return <TargetPicture label={label} note={words.touches} />;
  if (id === "read") return <TargetPicture label={label} note={words.groupCentre} group />;
  const Drawing = DRAWINGS[id];
  return <svg className="school-picture" viewBox="0 0 320 180" role="img" aria-label={label}><Drawing /></svg>;
}

const DRAWINGS: Record<Exclude<LessonId, "sights" | "target" | "read">, () => ReactNode> = {
  safety: Safety, stance: Stance, grip: Grip, zero: Zero, hold: Hold, breathing: Breathing,
  trigger: Trigger, follow: Follow, lower: Lower, start: WhiteTarget,
};

// ---------- Pieces that several drawings use ----------

function Label({ x, y, anchor = "middle", children }: { x: number; y: number; anchor?: "start" | "middle" | "end"; children: ReactNode }) {
  return <text className="school-label" x={x} y={y} textAnchor={anchor}>{children}</text>;
}

function Badge({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <g>
      <circle cx={x} cy={y} r="11" fill="var(--gold)" />
      <text x={x} y={y} className="school-badge">{children}</text>
    </g>
  );
}

/** Tick or cross, so that right and wrong do not depend on the colour. */
function Mark({ x, y, good }: { x: number; y: number; good: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <circle r="10" fill={good ? "#1f9d6b" : "#c22f3d"} stroke="none" />
      <path d={good ? "M-4.5 .5 L-1 4 L5 -3.5" : "M-3.8 -3.8 L3.8 3.8 M3.8 -3.8 L-3.8 3.8"} />
    </g>
  );
}

/** An air pistol from the side, about 200 wide and 110 high. The muzzle is on the right. */
function Pistol() {
  return (
    <g strokeLinejoin="round">
      <path d="M22 44 C16 60 8 80 4 98 C3 104 7 107 12 107 H40 C46 107 48 103 49 98 L58 58 V44 Z" fill="#c98a4b" />
      <path d="M2 97 H54 V106 C54 109 52 110 49 110 H6 C3 110 1 108 1 105 Z" fill="#a56b34" />
      <path d="M57 50 V62 C57 72 64 75 74 75 H84 C91 75 94 70 94 62 V50" fill="none" stroke="var(--school-metal)" strokeWidth="4" />
      <path d="M74 50 C73 57 74 62 78 66" fill="none" stroke="var(--gold)" strokeWidth="5" strokeLinecap="round" />
      <rect x="92" y="42" width="84" height="13" rx="6" fill="var(--school-soft)" />
      <path d="M20 26 H112 V50 H26 C20 50 16 46 16 40 V30 C16 28 18 26 20 26 Z" fill="var(--school-metal)" />
      <rect x="108" y="28" width="88" height="10" rx="3" fill="var(--school-metal)" />
      <path d="M20 26 V16 H30 V26 Z M184 28 V17 H191 V28 Z" fill="var(--school-metal)" />
    </g>
  );
}

function BullFromSide({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y - 34} width="8" height="68" rx="2" fill="var(--target-paper)" stroke="var(--school-soft)" />
      <rect x={x} y={y - 12} width="8" height="24" fill="var(--target-black)" />
    </g>
  );
}

/** What the shooter sees: rear sight and front sight in the front, x and y shift the front sight. */
function Sights({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g fill="#11151f">
      <rect x={-11 + x} y={y} width="22" height="60" />
      <path d="M-70 0 H-19 V30 H19 V0 H70 V60 H-70 Z" />
    </g>
  );
}

// ---------- One drawing per lesson ----------

function Safety() {
  const words = schoolText().pictures;
  return (
    <>
      <path d="M0 150 H320" stroke="var(--line)" strokeWidth="4" />
      <rect x="296" y="26" width="16" height="124" rx="4" fill="var(--school-soft)" />
      <BullFromSide x={284} y={74} />
      <g transform="translate(14 41)"><Pistol /></g>
      <path d="M218 74 H272 M264 67 L273 74 L264 81" fill="none" stroke="#1f9d6b" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Mark x={244} y={50} good />
      <Label x={228} y={106}>{words.muzzle}</Label>
      <Label x={312} y={170} anchor="end">{words.backstop}</Label>
    </>
  );
}

function TargetPicture({ label, note, group = false }: { label: string; note: string; group?: boolean }) {
  const shots = group
    ? [[14, 12], [18, 17], [21, 11], [16, 20], [24, 16], [19, 8], [12, 17], [22, 21], [17, 13], [26, 12]].map(([x, y]) => ({ x, y }))
    : [{ x: 6.6, y: 4 }];
  return (
    <figure className="school-target">
      <div>
        {group
          ? <ShotsPicture type={AIR_PISTOL_10M} shots={shots} showCentre label={label} />
          : (
            <svg className="target" viewBox="-22 -22 44 44" role="img" aria-label={label}>
              <rect x="-22" y="-22" width="44" height="44" fill="var(--target-paper)" />
              <TargetFace type={AIR_PISTOL_10M} />
              <circle cx={shots[0].x} cy={-shots[0].y} r="2.25" fill="var(--shot)" stroke="#fff" strokeWidth=".3" />
              <text className="school-ten" x="0" y="0">10</text>
              <text className="school-ten" x="0" y="-10">9</text>
            </svg>
          )}
      </div>
      <figcaption>{note}</figcaption>
    </figure>
  );
}

/** Right-handed shooter from above. The target is on the right, the toes point up. */
function FromAbove({ turn = 0 }: { turn?: number }) {
  return (
    <g transform={`rotate(${turn})`}>
      <g fill="var(--school-soft)" transform="scale(1 -1)">
        <rect x="-38" y="-10" width="16" height="42" rx="8" transform="rotate(8 -30 10)" />
        <rect x="20" y="-10" width="16" height="42" rx="8" transform="rotate(-8 28 10)" />
      </g>
      <path d="M34 0 H92" stroke="#d9a066" strokeWidth="11" strokeLinecap="round" />
      <rect x="90" y="-4" width="30" height="8" rx="2" fill="var(--school-metal)" />
      <ellipse rx="44" ry="17" fill="var(--primary)" />
      <circle r="14" fill="#8a5a3b" />
      <path d="M12 -5 L19 0 L12 5 Z" fill="#d9a066" />
    </g>
  );
}

function Stance() {
  const words = schoolText().pictures;
  return (
    <>
      <g transform="translate(56 92)"><FromAbove /></g>
      <path d="M180 92 H192" stroke="var(--school-soft)" strokeWidth="3" strokeDasharray="4 4" />
      <BullFromSide x={196} y={92} />
      <Label x={90} y={24}>{words.fromAbove}</Label>
      <path d="M216 14 V166" stroke="var(--line)" strokeWidth="3" />
      <g transform="translate(250 0)" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M-8 104 L-13 154 H-19 M8 104 L13 154 H19" stroke="var(--school-metal)" strokeWidth="11" />
        <path d="M0 62 V100" stroke="var(--primary)" strokeWidth="28" />
        <path d="M-12 58 L-23 78 L-9 96" stroke="var(--primary-deep)" strokeWidth="9" />
        <path d="M12 57 H42" stroke="#d9a066" strokeWidth="9" />
        <path d="M43 52 H58" stroke="var(--school-metal)" strokeWidth="6" />
        <circle cy="34" r="12" fill="#8a5a3b" />
      </g>
      <Label x={266} y={16}>{words.fromBehind}</Label>
    </>
  );
}

function Grip() {
  return (
    <g transform="translate(34 22) scale(1.25)">
      <Pistol />
      {/* Middle finger and thumb lie on the grip */}
      <g stroke="#d9a066" strokeWidth="11" strokeLinecap="round" fill="none">
        <path d="M20 44 C32 38 42 38 54 41" />
        <path d="M24 62 H54 M21 75 H51 M18 88 H47" />
      </g>
      <Badge x={4} y={40}>1</Badge>
      <Badge x={64} y={88}>2</Badge>
      <Badge x={46} y={8}>3</Badge>
      <Badge x={104} y={70}>4</Badge>
      <path d="M62 80 L56 66 M46 19 L42 34 M94 66 L82 60" stroke="var(--gold)" strokeWidth="2.5" />
    </g>
  );
}

function Zero() {
  const words = schoolText().pictures;
  return (
    <>
      {[{ y: 52, turn: -14, good: false }, { y: 138, turn: 0, good: true }].map(({ y, turn, good }) => (
        <g key={y}>
          <g transform={`translate(58 ${y})`}><FromAbove turn={turn} /></g>
          <path
            d={good ? `M184 ${y} H246` : `M180 ${y - 31} L246 ${y - 47}`}
            stroke={good ? "#1f9d6b" : "#c22f3d"} strokeWidth="3" strokeDasharray="6 5"
          />
          <g transform={`translate(250 ${y}) scale(1 .8)`}><BullFromSide x={0} y={0} /></g>
          <Mark x={290} y={y - 8} good={good} />
          <Label x={316} y={y + 20} anchor="end">{good ? words.right : words.wrong}</Label>
        </g>
      ))}
      <path d="M14 78 C2 92 2 100 12 112 M4 110 L13 113 L15 103" fill="none" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <Label x={104} y={99}>{words.feet}</Label>
    </>
  );
}

function Hold() {
  return (
    <>
      <rect width="320" height="180" fill="var(--target-paper)" />
      <circle cx="160" cy="54" r="40" fill="var(--target-black)" opacity=".8" />
      <ellipse cx="160" cy="112" rx="38" ry="11" fill="none" stroke="var(--primary-deep)" strokeWidth="3" strokeDasharray="6 5" />
      <g transform="translate(160 112)"><g className="school-float"><Sights /></g></g>
    </>
  );
}

const BREATH = "M20 142 C44 142 52 28 82 28 S112 82 132 82 S158 66 172 66 S206 122 232 122 H300";

function Breathing() {
  const [up, out, again, hold] = schoolText().pictures.breath;
  return (
    <>
      <rect x="232" y="16" width="72" height="136" rx="10" fill="var(--gold)" opacity=".28" />
      <circle cx="268" cy="98" r="11" fill="var(--target-black)" />
      <path d={BREATH} fill="none" stroke="var(--primary)" strokeWidth="6" strokeLinecap="round" />
      <circle className="school-breath" r="9" fill="var(--shot)" stroke="#fff" strokeWidth="3" style={{ offsetPath: `path("${BREATH}")` }} />
      <Badge x={32} y={82}>1</Badge>
      <Badge x={122} y={46}>2</Badge>
      <Badge x={196} y={58}>3</Badge>
      <Badge x={268} y={34}>4</Badge>
      <Label x={14} y={172} anchor="start">{up}</Label>
      <Label x={134} y={34} anchor="start">{out}</Label>
      <Label x={146} y={130}>{again}</Label>
      <Label x={308} y={172} anchor="end">{hold}</Label>
    </>
  );
}

function Trigger() {
  const words = schoolText().pictures;
  // How far the finger reaches over the trigger.
  const fingers = [
    { x: 54, reach: 14, label: words.tooShort, good: false },
    { x: 160, reach: 26, label: words.middle, good: true },
    { x: 266, reach: 48, label: words.tooDeep, good: false },
  ];
  return (
    <>
      {fingers.map(({ x, reach, label, good }) => (
        <g key={x}>
          {/* Finger from the front with its two joints, the trigger is the golden bar */}
          <g transform={`translate(${x + 5 - reach} 0)`}>
            <path d="M46 62 H14 C-4 62 -4 92 14 92 H46 Z" fill="#d9a066" />
            <path d="M37 65 C34 73 34 81 37 89" fill="none" stroke="#a9713f" strokeWidth="2.5" />
          </g>
          <rect x={x - 4} y="44" width="9" height="66" rx="4" fill="var(--gold)" stroke="#8a6412" strokeWidth="1.5" />
          <Mark x={x} y={24} good={good} />
          <Label x={x} y={138}>{label}</Label>
        </g>
      ))}
      <path d="M107 20 V140 M213 20 V140" stroke="var(--line)" strokeWidth="3" />
    </>
  );
}

function Follow() {
  const words = schoolText().pictures;
  return (
    <>
      <rect x="62" y="74" width="234" height="26" rx="13" fill="var(--primary)" />
      <text className="school-on-bar" x="179" y="87">{words.stay}</text>
      <path d="M24 87 H62" stroke="var(--school-soft)" strokeWidth="6" />
      <circle cx="24" cy="87" r="10" fill="var(--gold)" />
      <circle cx="62" cy="87" r="10" fill="var(--shot)" stroke="var(--card)" strokeWidth="3" />
      <path d="M24 74 V46 M62 102 V126" stroke="var(--school-soft)" strokeWidth="2.5" />
      <Label x={14} y={38} anchor="start">{words.release}</Label>
      <Label x={14} y={144} anchor="start">{words.leaves} (≈ 1/100 {words.seconds})</Label>
    </>
  );
}

function Lower() {
  const words = schoolText().pictures;
  const at = (seconds: number) => 20 + seconds * 28;
  return (
    <>
      <rect x={at(0)} y="70" width={at(6) - at(0) - 2} height="34" rx="10" fill="#1f9d6b" />
      <rect x={at(6)} y="70" width={at(10) - at(6)} height="34" rx="10" fill="#c22f3d" />
      <text className="school-on-bar" x={at(3)} y="87">{words.shoot}</text>
      <text className="school-on-bar" x={at(8)} y="87">{words.lowerNow}</text>
      <Mark x={at(3)} y={46} good />
      <path d={`M${at(8)} 34 V56 M${at(8) - 9} 48 L${at(8)} 58 L${at(8) + 9} 48`} fill="none" stroke="#c22f3d" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {[0, 3, 6, 10].map((s) => <Label key={s} x={at(s)} y={128}>{s} {words.seconds}</Label>)}
    </>
  );
}

function WhiteTarget() {
  return (
    <>
      <rect x="85" y="15" width="150" height="150" rx="8" fill="var(--target-paper)" stroke="var(--school-soft)" strokeWidth="2" />
      {[[150, 84], [161, 96], [170, 82], [157, 72], [175, 98], [148, 100], [166, 106], [180, 86], [160, 88], [152, 92]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="var(--shot)" stroke="#fff" />
      ))}
    </>
  );
}

// ---------- Try it yourself ----------

/** The shooter moves the front sight and sees where the shot would land. */
function SightsGame() {
  const words = schoolText().sightsGame;
  const [side, setSide] = useState(0.4);
  const [height, setHeight] = useState(0);
  const hit = { x: hitOffsetMm(side), y: hitOffsetMm(height) };
  const sight = describeOffset({ x: side, y: height }, 0.05);
  const isAligned = !sight;
  return (
    <section className="card school-game">
      <p><strong>{words.hint}</strong></p>
      <div className="school-game-pictures" aria-hidden="true">
        <svg className="target" viewBox="-80 -80 160 160">
          <rect x="-80" y="-80" width="160" height="160" fill="var(--target-paper)" />
          <circle cy="-40" r="26" fill="var(--target-black)" opacity=".75" />
          <Sights x={side * 14} y={-height * 14} />
        </svg>
        <ShotsPicture type={AIR_PISTOL_10M} shots={[hit]} label="" />
      </div>
      <label className="field"><span>{words.side}</span>
        <input type="range" min="-0.5" max="0.5" step="0.1" value={side} onChange={(e) => setSide(Number(e.target.value))} />
      </label>
      <label className="field"><span>{words.height}</span>
        <input type="range" min="-0.5" max="0.5" step="0.1" value={height} onChange={(e) => setHeight(Number(e.target.value))} />
      </label>
      <p className="point-note" aria-live="polite">{isAligned ? words.centred : words.result(sight, describeOffset(hit, 1)!)}</p>
      <button className="button small" disabled={isAligned} onClick={() => { setSide(0); setHeight(0); }}>
        <Icon name="tap" size={20} /> {words.reset}
      </button>
    </section>
  );
}
