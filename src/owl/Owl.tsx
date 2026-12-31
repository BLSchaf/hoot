export type OwlMood = "happy" | "cheer" | "think" | "worried";

interface Props {
  mood?: OwlMood;
  size?: number;
}

/** Officer Hoot, the mascot. Drawn in code, so it is sharp at every size. */
export function Owl({ mood = "happy", size = 120 }: Props) {
  return (
    <svg className={`owl owl-${mood}`} width={size} height={size * 1.05} viewBox="0 0 200 210" aria-hidden="true">
      <ellipse className="owl-shadow" cx="100" cy="201" rx="50" ry="6" />
      <g className="owl-body">
        <Feet />
        <Wing side="left" raised={mood === "cheer"} />
        <Wing side="right" raised={mood === "cheer" || mood === "think"} />
        {/* Ear tufts and body in one soft shape */}
        <path
          d="M35 66 C23 48 21 30 29 20 C39 25 47 33 54 44 H146
             C153 33 161 25 171 20 C179 30 177 48 165 66 C173 84 174 106 172 128
             C170 172 142 194 100 194 C58 194 30 172 28 128 C26 106 27 84 35 66 Z"
          fill="#b9805a"
        />
        <Belly />
        <Face mood={mood} />
        <Cap />
      </g>
    </svg>
  );
}

function Feet() {
  return (
    <g fill="#ffb02e">
      <path d="M66 190 q-9 13 2 13 q5 0 6 -5 q2 6 8 5 q6 -1 6 -6 q3 4 7 1 q6 -6 -4 -12 Z" />
      <path d="M134 190 q9 13 -2 13 q-5 0 -6 -5 q-2 6 -8 5 q-6 -1 -6 -6 q-3 4 -7 1 q-6 -6 4 -12 Z" />
    </g>
  );
}

function Wing({ side, raised }: { side: "left" | "right"; raised: boolean }) {
  const mirror = side === "right" ? "translate(200 0) scale(-1 1)" : undefined;
  return (
    <g transform={mirror}>
      <path
        className={raised ? "owl-wing-raised" : "owl-wing"}
        d={raised
          ? "M40 132 C22 126 6 106 5 88 C5 80 14 78 20 84 C30 94 42 104 48 116 Z"
          : "M34 112 C18 124 14 150 24 164 C28 170 36 166 38 160 L46 122 Z"}
        fill="#96623f"
      />
    </g>
  );
}

function Belly() {
  return (
    <g>
      <path d="M100 126 C134 126 146 146 143 164 C140 183 122 190 100 190 C78 190 60 183 57 164 C54 146 66 126 100 126 Z" fill="#ffe9cc" />
      <g fill="none" stroke="#eec896" strokeWidth="4" strokeLinecap="round">
        <path d="M74 160 q5 6 10 0 M116 160 q5 6 10 0 M84 175 q5 6 10 0 M106 175 q5 6 10 0" />
      </g>
      {/* Tie */}
      <path d="M94 133 h12 l-3 8 h-6 Z M97 141 h6 l5 22 -8 9 -8 -9 Z" fill="#24376f" />
    </g>
  );
}

function Face({ mood }: { mood: OwlMood }) {
  return (
    <g>
      {/* Light mask around the eyes */}
      <circle cx="68" cy="100" r="35" fill="#ffe9cc" />
      <circle cx="132" cy="100" r="35" fill="#ffe9cc" />
      {/* Closes the gap between mask and belly, which looked like a beard */}
      <path d="M100 108 L112 128 H88 Z" fill="#ffe9cc" />
      <Eye x={71} mood={mood} />
      <Eye x={129} mood={mood} />
      <ellipse cx="45" cy="122" rx="10" ry="6.5" fill="#ff9f9f" opacity=".75" />
      <ellipse cx="155" cy="122" rx="10" ry="6.5" fill="#ff9f9f" opacity=".75" />
      {mood === "cheer" ? (
        <g>
          <path d="M88 111 Q100 105 112 111 Q110 130 100 131 Q90 130 88 111 Z" fill="#ffb02e" />
          <path d="M93 115 Q100 112 107 115 Q105 125 100 125 Q95 125 93 115 Z" fill="#d9485f" />
        </g>
      ) : (
        <path d="M90 110 Q100 104 110 110 Q108 121 100 126 Q92 121 90 110 Z" fill="#ffb02e" />
      )}
    </g>
  );
}

function Eye({ x, mood }: { x: number; mood: OwlMood }) {
  if (mood === "cheer") {
    return (
      <path
        d={`M${x - 16} 104 Q${x} 82 ${x + 16} 104`}
        fill="none" stroke="#2a2036" strokeWidth="7" strokeLinecap="round"
      />
    );
  }
  // When thinking, the owl looks up to the side.
  const [dx, dy] = mood === "think" ? [5, -6] : [0, 0];
  return (
    <g>
      <g className="owl-eye">
        <circle cx={x + dx} cy={100 + dy} r="21" fill="#2a2036" />
        <circle cx={x + dx + 7} cy={92 + dy} r="7.5" fill="#fff" />
        <circle cx={x + dx - 7} cy={108 + dy} r="4" fill="#fff" />
        <path
          d={`M${x + dx - 13} ${111 + dy} A17 17 0 0 0 ${x + dx + 13} ${111 + dy}`}
          fill="none" stroke="#7a5bd0" strokeWidth="4" strokeLinecap="round" opacity=".8"
        />
      </g>
      {mood === "worried" && (
        <path
          d={x < 100 ? `M${x - 18} 76 L${x + 8} 68` : `M${x + 18} 76 L${x - 8} 68`}
          stroke="#7d4f31" strokeWidth="6" strokeLinecap="round"
        />
      )}
    </g>
  );
}

function Cap() {
  return (
    <g>
      <path d="M40 40 C40 14 66 5 100 5 C134 5 160 14 160 40 C160 47 152 52 146 54 H54 C48 52 40 47 40 40 Z" fill="#2c4593" />
      <path d="M40 40 C40 30 44 23 52 18 C48 32 52 44 60 54 H54 C48 52 40 47 40 40 Z" fill="#24376f" />
      <path d="M51 47 H149 V60 H51 Z" fill="#1a2852" />
      <path d="M51 51 H149" stroke="#ffc83d" strokeWidth="3" strokeDasharray="7 5" />
      <path d="M47 59 Q100 48 153 59 Q150 75 100 72 Q50 75 47 59 Z" fill="#141f42" />
      <path d="M62 63 Q100 56 138 63" fill="none" stroke="#5870b8" strokeWidth="3" strokeLinecap="round" />
      {/* Badge: a gold shield with a star */}
      <path d="M100 11 L117 17 V29 C117 39 109 45 100 48 C91 45 83 39 83 29 V17 Z" fill="#ffc83d" stroke="#e59b12" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 18 l3.4 7 7.6 .9 -5.6 5.3 1.5 7.6 -6.9 -3.8 -6.9 3.8 1.5 -7.6 -5.6 -5.3 7.6 -.9 Z" fill="#fff" />
    </g>
  );
}
