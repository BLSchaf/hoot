const COLOURS = ["var(--gold)", "var(--primary)", "var(--shot)", "#54c7a5"];

/** A short shower for personal bests. Pure decoration. */
export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLOURS[i % COLOURS.length],
            animationDelay: `${(i % 9) * 0.12}s`,
            rotate: `${i * 40}deg`,
          }}
        />
      ))}
    </div>
  );
}
