import { hueOfPhase } from '../../core/observables';

export function PhaseDisc({ qubit, prob1, phase, size = 96 }: { qubit: number; prob1: number; phase: number; size?: number }) {
  const r = size / 2 - 10;
  const circumference = 2 * Math.PI * r;
  const hue = hueOfPhase(phase);
  const angle = phase;
  const tipX = size / 2 + Math.cos(angle) * r * 0.72;
  const tipY = size / 2 - Math.sin(angle) * r * 0.72;
  return (
    <div style={{ textAlign: 'center' }}>
      <svg width={size} height={size} role="img" aria-label={`q${qubit} 相位盘，P(1)=${prob1.toFixed(3)}，相位 ${(phase * 180 / Math.PI).toFixed(0)} 度`}>
        <title>{`q${qubit}: P(|1⟩)=${prob1.toFixed(4)}，相位=${(phase * 180 / Math.PI).toFixed(1)}°`}</title>
        <circle cx={size / 2} cy={size / 2} r={r} fill="var(--panel-3)" stroke="var(--border)" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={`hsl(${hue} 80% 62%)`} strokeWidth={7} strokeLinecap="round"
          strokeDasharray={`${Math.max(0, Math.min(1, prob1)) * circumference} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          opacity={0.85}
        />
        <line x1={size / 2} y1={size / 2} x2={tipX} y2={tipY} stroke={`hsl(${hue} 90% 70%)`} strokeWidth={2.5} strokeLinecap="round" />
        <circle cx={size / 2} cy={size / 2} r={3} fill="var(--text)" />
        <text x={size / 2} y={size / 2 + 4} textAnchor="middle" fontSize={10} fill="var(--text-2)" className="mono">
          {(phase * 180 / Math.PI).toFixed(0)}°
        </text>
      </svg>
      <div className="subtle" style={{ fontSize: 10 }}>q{qubit} · P(1)={prob1.toFixed(3)}</div>
    </div>
  );
}
