export default function BreathingRing({ intensity, label, color, sublabel }) {
  return (
    <div className="breathing-ring-wrap">
      <div className="breathing-ring" style={{ color }}>
        <div
          className="breathing-ring-core"
          style={{
            backgroundColor: color,
            '--ring-glow-1': `color-mix(in srgb, ${color} 14%, transparent)`,
            '--ring-glow-2': `color-mix(in srgb, ${color} 55%, transparent)`,
          }}
        >
          <span className="value">{intensity ?? '–'}</span>
          <span className="label">{label}</span>
        </div>
      </div>
      {sublabel && <p className="muted" style={{ position: 'absolute', marginTop: 220 }}>{sublabel}</p>}
    </div>
  );
}
