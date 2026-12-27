// The small drawings on the start page. Each one shows what happens in its world.
// The classes (e.g. "move-knob") are animated in styles.css when the mouse is over the tile.

export function InterviewPicture() {
  return (
    <svg className="picture" viewBox="0 0 380 230" aria-hidden="true">
      {/* the question of the AI */}
      <g className="move-question">
        <path d="M34 0h196a34 34 0 0 1 34 34v44a34 34 0 0 1-34 34H52L0 138V34A34 34 0 0 1 34 0z" fill="#6d93ff" />
        <text x="132" y="78" textAnchor="middle" fontSize="64" fontWeight="600" fill="#fff">
          ?
        </text>
      </g>
      {/* the answer of the expert */}
      <g className="move-answer">
        <path d="M150 92h196a34 34 0 0 1 34 34v104l-52-26H150a34 34 0 0 1-34-34v-44a34 34 0 0 1 34-34z" fill="#fff" />
        <circle className="dot dot-1" cx="204" cy="148" r="11" fill="#1b48d6" />
        <circle className="dot dot-2" cx="248" cy="148" r="11" fill="#1b48d6" />
        <circle className="dot dot-3" cx="292" cy="148" r="11" fill="#1b48d6" />
      </g>
    </svg>
  );
}

export function KnowledgePicture() {
  return (
    <svg className="picture" viewBox="0 0 220 96" aria-hidden="true">
      <rect x="0" y="0" width="84" height="54" rx="18" fill="#7fd3a0" />
      <text x="42" y="34" textAnchor="middle" fontSize="19" fontWeight="600" fill="#0d3a28">
        230°
      </text>
      <rect x="90" y="0" width="130" height="54" rx="18" fill="#0c6b46" />
      <text x="155" y="34" textAnchor="middle" fontSize="19" fontWeight="600" fill="#fff">
        225°
      </text>
      <rect x="0" y="77" width="220" height="6" rx="3" fill="#7fd3a0" />
      <circle className="move-knob" cx="178" cy="80" r="14" fill="#fff" />
    </svg>
  );
}

// The stairs show the real progress: passed modules are dark, the next one is white
export function LearningPicture({ passed, count }) {
  const width = 200 / count - 6;

  return (
    <svg className="picture" viewBox="0 0 200 110" aria-hidden="true">
      {Array.from({ length: count }, (_, number) => {
        const height = 32 + (78 / Math.max(1, count - 1)) * number;
        const color = number < passed ? "#8a5a00" : number === passed ? "#ffffff" : "#f0b929";
        return (
          <rect
            key={number}
            className={number === Math.min(passed, count - 1) ? "move-step" : undefined}
            x={number * (width + 6)}
            y={110 - height}
            width={width}
            height={height + 20}
            rx="12"
            fill={color}
          />
        );
      })}
    </svg>
  );
}

export function DocumentsPicture() {
  return (
    <svg className="picture" viewBox="0 0 190 112" aria-hidden="true">
      <rect className="move-sheet-left" x="22" y="18" width="84" height="110" rx="14" fill="#f47a55" />
      <rect className="move-sheet-right" x="84" y="18" width="84" height="110" rx="14" fill="#ffd9cc" />
      <g className="move-sheet">
        <rect x="52" y="4" width="88" height="124" rx="14" fill="#fff" />
        <rect x="68" y="24" width="56" height="8" rx="4" fill="#c9cfda" />
        <rect x="68" y="42" width="56" height="16" rx="6" fill="#ffb59c" />
        <rect x="68" y="68" width="42" height="8" rx="4" fill="#c9cfda" />
        <rect x="68" y="86" width="50" height="8" rx="4" fill="#c9cfda" />
      </g>
    </svg>
  );
}

export function OverviewPicture() {
  return (
    <svg className="picture" viewBox="0 0 200 104" aria-hidden="true">
      <g className="move-row-1">
        <rect x="0" y="0" width="172" height="44" rx="16" fill="#fff" />
        <rect x="18" y="18" width="84" height="8" rx="4" fill="#bdb3f2" />
        <circle cx="146" cy="22" r="9" fill="#5a48c8" />
      </g>
      <g className="move-row-2">
        <rect x="28" y="54" width="172" height="44" rx="16" fill="#a99bf0" />
        <rect x="46" y="72" width="62" height="8" rx="4" fill="#ece8ff" />
        <circle cx="174" cy="76" r="9" fill="#ece8ff" />
      </g>
    </svg>
  );
}
