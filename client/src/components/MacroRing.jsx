export default function MacroRing({ label, value, target, unit = 'g', color = '#1e4d3b' }) {
  const safeTarget = Math.max(1, Number(target || 1));
  const safeVal = Math.max(0, Number(value || 0));
  const pct = Math.min(100, Math.round((safeVal / safeTarget) * 100));
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="ring-item">
      <div className="ring-svg-wrap">
        <svg width="82" height="82" viewBox="0 0 82 82" style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx="41"
            cy="41"
            r={radius}
            fill="none"
            stroke="#e8e3d9"
            strokeWidth="7"
          />
          <circle
            cx="41"
            cy="41"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.45s ease' }}
          />
        </svg>
        <div className="ring-center">
          <div className="ring-num">{Math.round(safeVal)}</div>
          <div className="ring-pct">{pct}%</div>
        </div>
      </div>
      <div className="ring-label">{label}</div>
      <div className="ring-target">
        / {safeTarget} {unit}
      </div>
    </div>
  );
}
