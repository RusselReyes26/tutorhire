export function DigitalGlobe() {
  const connections = [
    { x1: 120, y1: 80, x2: 200, y2: 60 },
    { x1: 200, y1: 60, x2: 280, y2: 100 },
    { x1: 80, y1: 150, x2: 160, y2: 180 },
    { x1: 160, y1: 180, x2: 240, y2: 160 },
    { x1: 240, y1: 160, x2: 300, y2: 200 },
    { x1: 100, y1: 220, x2: 180, y2: 240 },
    { x1: 180, y1: 240, x2: 260, y2: 220 },
  ]

  const nodes = [
    { cx: 120, cy: 80 }, { cx: 200, cy: 60 }, { cx: 280, cy: 100 },
    { cx: 80, cy: 150 }, { cx: 160, cy: 180 }, { cx: 240, cy: 160 },
    { cx: 300, cy: 200 }, { cx: 100, cy: 220 }, { cx: 180, cy: 240 }, { cx: 260, cy: 220 },
  ]

  return (
    <div className="landing-globe" aria-hidden="true">
      <svg viewBox="0 0 400 400" fill="none">
        <defs>
          <radialGradient id="globeGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(46,135,245,0.3)" />
            <stop offset="70%" stopColor="rgba(46,135,245,0.05)" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
          <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2e87f5" stopOpacity="0" />
            <stop offset="50%" stopColor="#5eb0ff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#2e87f5" stopOpacity="0" />
          </linearGradient>
        </defs>

        <circle cx="200" cy="200" r="180" fill="url(#globeGrad)" stroke="rgba(46,135,245,0.2)" strokeWidth="1" />
        <ellipse cx="200" cy="200" rx="180" ry="60" stroke="rgba(46,135,245,0.15)" strokeWidth="0.5" fill="none" />
        <ellipse cx="200" cy="200" rx="180" ry="120" stroke="rgba(46,135,245,0.1)" strokeWidth="0.5" fill="none" />
        <ellipse cx="200" cy="200" rx="60" ry="180" stroke="rgba(46,135,245,0.1)" strokeWidth="0.5" fill="none" />
        <ellipse cx="200" cy="200" rx="120" ry="180" stroke="rgba(46,135,245,0.08)" strokeWidth="0.5" fill="none" />

        {connections.map((c, i) => (
          <line
            key={i}
            x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2}
            stroke="url(#lineGrad)"
            strokeWidth="1"
            opacity="0.6"
          >
            <animate attributeName="opacity" values="0.3;0.8;0.3" dur={`${2 + i * 0.3}s`} repeatCount="indefinite" />
          </line>
        ))}

        {nodes.map((n, i) => (
          <g key={i}>
            <circle cx={n.cx} cy={n.cy} r="4" fill="#5eb0ff" opacity="0.8">
              <animate attributeName="r" values="3;5;3" dur={`${1.5 + i * 0.2}s`} repeatCount="indefinite" />
            </circle>
            <circle cx={n.cx} cy={n.cy} r="8" fill="none" stroke="#5eb0ff" strokeWidth="0.5" opacity="0.4">
              <animate attributeName="r" values="6;12;6" dur={`${2 + i * 0.15}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.4;0;0.4" dur={`${2 + i * 0.15}s`} repeatCount="indefinite" />
            </circle>
          </g>
        ))}
      </svg>
    </div>
  )
}
