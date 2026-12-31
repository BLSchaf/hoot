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

const SKIN = "#d9a066";
const SKIN_LINE = "#a9713f";
const HAIR = "#5b3a26";

/**
 * Right-handed shooter from above. The target is on the left, as in the view from the front.
 * The body is opened by 20 degrees towards the target, most shooters stand 0 to 30 degrees open.
 */
function FromAbove({ turn = 0 }: { turn?: number }) {
  return (
    <g transform={`rotate(${180 + turn})`} strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(0 -10) rotate(20)">
        {[{ x: -24, toeOut: -10 }, { x: 24, toeOut: 10 }].map(({ x, toeOut }) => (
          <g key={x} transform={`translate(${x} 0) rotate(${toeOut})`}>
            <path d="M-8 6 V-24 C-8 -40 8 -40 8 -24 V6 Z" fill="var(--school-metal)" />
            <path d="M-4 -22 H4 M-4 -17 H4" stroke="var(--school-soft)" strokeWidth="2" />
          </g>
        ))}
        {/* Free arm: the hand is in the front pocket */}
        <path d="M-35 0 L-46 -3 L-34 -15" fill="none" stroke="var(--primary-deep)" strokeWidth="11" />
      </g>
      {/* Shoulder, arm and pistol form one line to the target */}
      <path d="M62 0 H90" stroke={SKIN} strokeWidth="9" />
      <path d="M30 0 H64" stroke="var(--primary-deep)" strokeWidth="14" />
      <rect x="84" y="-9" width="20" height="18" rx="8" fill={SKIN} />
      <path d="M92 -8 V-4 M98 -8 V-4" stroke={SKIN_LINE} strokeWidth="1.5" />
      <rect x="88" y="-3.5" width="36" height="7" rx="2" fill="var(--school-metal)" />
      <path d="M-42 0 C-42 -12 -24 -15 0 -15 S42 -11 42 0 S24 16 0 16 S-42 12 -42 0 Z" fill="var(--primary)" transform="translate(0 -10) rotate(20)" />
      {/* The head is turned towards the target */}
      <g transform="translate(0 -5)">
        <path d="M12 -4 L20 0 L12 4 Z" fill={SKIN} stroke={SKIN} strokeWidth="2" />
        <ellipse cx="2" rx="14" ry="12" fill={SKIN} />
        <ellipse cy="-12" cx="1" rx="3.5" ry="2.5" fill={SKIN} />
        <ellipse cy="12" cx="1" rx="3.5" ry="2.5" fill={SKIN} />
        <path d="M9 -10 C5 -14 -15 -14 -15 0 S5 14 9 10 C12 5 12 -5 9 -10 Z" fill={HAIR} />
      </g>
    </g>
  );
}

/** The same shooter from the front. The head is turned to the target, so it is seen from the side. */
function FromFront() {
  return (
    <g transform="scale(-1 1)" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-13 98 H13 L20 152 H8 L0 114 L-8 152 H-20 Z" fill="var(--school-metal)" stroke="var(--school-metal)" strokeWidth="3" />
      {/* Shoes with the toes towards the viewer */}
      <path d="M-20 153 C-25 165 -8 166 -8 153 Z M20 153 C25 165 8 166 8 153 Z" fill={HAIR} stroke={HAIR} strokeWidth="2" />
      <path d="M-17 155 H-11 M11 155 H17" stroke="#fff" strokeWidth="1.5" />
      <path d="M-5 38 H5 V54 H-5 Z" fill={SKIN} />
      {/* Pistol, hand and shooting arm */}
      <path d="M46 44 H63 V48 H54 L52 57 H46 Z" fill="var(--school-metal)" stroke="var(--school-metal)" strokeWidth="1.5" />
      <path d="M34 54 H47" stroke={SKIN} strokeWidth="7" />
      <path d="M47 50 L52 51 M47 54 L51 55" stroke={SKIN} strokeWidth="4" />
      <path d="M12 54.5 H35" stroke="var(--primary-deep)" strokeWidth="11" />
      <path d="M-6 50 H6 C13 51 18 54 18 61 L14 80 V96 H-14 V80 L-18 61 C-18 54 -13 51 -6 50 Z" fill="var(--primary)" />
      {/* Neckline, belt with buckle and fly show that this is the front */}
      <path d="M-6 50 L0 58 L6 50 Z" fill={SKIN} />
      <path d="M-7 50 L0 59 L7 50" fill="none" stroke="var(--card)" strokeWidth="2" />
      <path d="M-14 97 H14" stroke={HAIR} strokeWidth="4" strokeLinecap="butt" />
      <rect x="-3" y="94.5" width="6" height="5" rx="1" fill="var(--gold)" />
      <path d="M0 101 V110 M8 101 L14 107" fill="none" stroke="var(--school-soft)" strokeWidth="1.5" />
      {/* Free arm: the hand disappears in the front pocket */}
      <path d="M-20 92 L-11 105" stroke={SKIN} strokeWidth="7" />
      <path d="M-15 109 L-4 101 L-4 112 L-13 117 Z" fill="var(--school-metal)" />
      <path d="M-15 109 L-5 102" stroke="var(--school-soft)" strokeWidth="2" />
      <path d="M-14 59 L-27 78 L-20 91" fill="none" stroke="var(--primary-deep)" strokeWidth="9" />
      <g transform="translate(0 7)">
        <path d="M-9 30 C-9 20 10 19 11 29 L14 35 L11 36 V41 C11 44 6 45 2 44 L-5 42 Z" fill={SKIN} />
        <path d="M11 27 C10 15 -12 14 -13 29 C-13 37 -9 42 -5 43 C-3 40 -2 38 -2 34 L3 28 Z" fill={HAIR} />
        <ellipse cx="0" cy="34" rx="2.5" ry="3.5" fill={SKIN} stroke={SKIN_LINE} />
        <circle cx="8" cy="31.5" r="1.2" fill="#17203a" />
      </g>
    </g>
  );
}

function Stance() {
  const words = schoolText().pictures;
  return (
    <>
      <g transform="translate(152 86)"><FromAbove /></g>
      <path d="M24 86 H16" stroke="var(--school-soft)" strokeWidth="3" strokeDasharray="4 4" />
      <BullFromSide x={6} y={86} />
      <Label x={112} y={24}>{words.fromAbove}</Label>
      <path d="M213 14 V166" stroke="var(--line)" strokeWidth="3" />
      <g transform="translate(284 2)"><FromFront /></g>
      <Label x={268} y={16}>{words.fromFront}</Label>
    </>
  );
}

/** Seen from the left, because only there the thumb and the fingertips are visible. The muzzle is on the left. */
function Grip() {
  return (
    <>
      <g transform="translate(236 24) scale(-1.15 1.15)" strokeLinecap="round" strokeLinejoin="round">
        {/* Forearm and palm behind the grip */}
        <path d="M-90 66 L-34 54 C-20 50 -8 38 6 35 C18 32 30 36 34 46 V94 H14 C2 98 -10 94 -20 88 L-90 104 Z" fill={SKIN} />
        <path d="M-90 60 L-52 52 L-46 100 L-90 110 Z" fill="var(--primary)" />
        {/* The index finger comes down from the far side and lies in front of the trigger */}
        <path d="M36 36 L66 54 L84 60" fill="none" stroke={SKIN_LINE} strokeWidth="13" />
        <path d="M36 36 L66 54 L84 60" fill="none" stroke={SKIN} strokeWidth="11" />
        <Pistol />
        {/* Middle, ring and little finger reach around the front of the grip */}
        {[{ y: 65, from: 58, to: 25 }, { y: 77.5, from: 55, to: 23 }, { y: 89.5, from: 51, to: 22 }].map(({ y, from, to }) => (
          <g key={y}>
            <path d={`M${from} ${y} H${to}`} stroke={SKIN_LINE} strokeWidth="13" />
            <path d={`M${from} ${y} H${to}`} stroke={SKIN} strokeWidth="11" />
            <path d={`M${to - 1} ${y} H${to + 3}`} stroke="#f0c79a" strokeWidth="5.5" />
          </g>
        ))}
        {/* The thumb lies along the side */}
        <path d="M-8 46 C2 35 12 37 24 37 C34 36 44 34 54 33 C63 32 65 43 57 46 C47 49 40 49 32 51 C22 54 14 60 6 72 Z" fill={SKIN} />
        <path d="M14 37 C18 37 34 36 54 33 C63 32 65 43 57 46 C47 49 40 49 32 51 C22 54 16 58 11 65" fill="none" stroke={SKIN_LINE} strokeWidth="1.5" />
        <path d="M34 39 C35.5 41 35.5 43 35 45 M37.5 39 C39 41 39 43 38.5 45" fill="none" stroke={SKIN_LINE} strokeWidth="1.2" />
        <ellipse cx="55" cy="38" rx="4.5" ry="2.8" transform="rotate(-9 55 38)" fill="#f0c79a" />
      </g>
      <path d="M247 38 L234 68 M150 128 L172 101 M190 24 L186 70 M118 122 L137 95" stroke="var(--gold)" strokeWidth="3" />
      <Badge x={251} y={32}>1</Badge>
      <Badge x={146} y={136}>2</Badge>
      <Badge x={190} y={20}>3</Badge>
      <Badge x={112} y={126}>4</Badge>
    </>
  );
}

function Zero() {
  const words = schoolText().pictures;
  return (
    <>
      {[{ y: 45, turn: 12, good: false }, { y: 122, turn: 0, good: true }].map(({ y, turn, good }) => (
        <g key={y}>
          <g transform={`translate(262 ${y})`}><FromAbove turn={turn} /></g>
          <path
            d={good ? `M134 ${y} H74` : `M136 ${y - 27} L74 ${y - 40}`}
            stroke={good ? "#1f9d6b" : "#c22f3d"} strokeWidth="3" strokeDasharray="6 5"
          />
          <g transform={`translate(62 ${y}) scale(1 .8)`}><BullFromSide x={0} y={0} /></g>
          <Mark x={30} y={y - 8} good={good} />
          <Label x={4} y={y + 20} anchor="start">{good ? words.right : words.wrong}</Label>
        </g>
      ))}
      {/* The way the shooter has to turn: anticlockwise */}
      <path d="M208 74 A14 14 0 0 0 207 102" fill="none" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round" />
      <path d="M206 95.5 V108.5 L215 102 Z" fill="var(--gold)" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
      <Label x={134} y={92}>{words.feet}</Label>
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
