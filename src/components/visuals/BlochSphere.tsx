import { useRef, useState } from 'react';
import type { BlochVector } from '../../core/observables';

function project(x: number, y: number, z: number, yaw: number, pitch: number) {
  const xr = x * Math.cos(yaw) - y * Math.sin(yaw);
  const yr = x * Math.sin(yaw) + y * Math.cos(yaw);
  const zr = yr * Math.sin(pitch) + z * Math.cos(pitch);
  return { x: xr, y: -zr, depth: yr * Math.cos(pitch) - z * Math.sin(pitch) };
}

export function BlochSphere({ qubit, bloch }: { qubit: number; bloch: BlochVector }) {
  const [yaw, setYaw] = useState(0.5);
  const [pitch, setPitch] = useState(0.2);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const size = 196;
  const cx = size / 2;
  const cy = size / 2;
  const R = 72;
  const scale = (v: { x: number; y: number }) => ({ x: cx + v.x * R, y: cy + v.y * R });
  const axes = [
    { label: 'x', p: project(1, 0, 0, yaw, pitch), color: 'var(--gate-rotate)' },
    { label: 'y', p: project(0, 1, 0, yaw, pitch), color: 'var(--success)' },
    { label: 'z', p: project(0, 0, 1, yaw, pitch), color: 'var(--gate-display)' },
  ];
  const vector = project(bloch.x, bloch.y, bloch.z, yaw, pitch);
  const end = scale(vector);
  const mixed = bloch.r < 0.95;

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">布洛赫球 · q{qubit}</span>
        <span className="card-hint">拖拽旋转视角</span>
      </div>
      <svg
        width={size} height={size} viewBox={`0 0 ${size} ${size}`}
        style={{ display: 'block', margin: '0 auto', touchAction: 'none', cursor: 'grab' }}
        role="img"
        aria-label={`q${qubit} 布洛赫向量，模长 ${bloch.r.toFixed(3)}`}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, yaw, pitch };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          setYaw(drag.current.yaw + (event.clientX - drag.current.x) / 130);
          setPitch(Math.max(-1.2, Math.min(1.2, drag.current.pitch + (event.clientY - drag.current.y) / 130)));
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        <defs>
          <marker id="arrow-bloch" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 z" fill="var(--primary)" />
          </marker>
          <radialGradient id="sphere-fill">
            <stop offset="0%" stopColor="var(--panel-3)" stopOpacity="0.8" />
            <stop offset="100%" stopColor="var(--panel)" stopOpacity="0.2" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={R} fill="url(#sphere-fill)" stroke="var(--border-strong)" />
        <ellipse cx={cx} cy={cy} rx={R} ry={R * Math.abs(Math.sin(pitch + 0.35)) + 6} fill="none" stroke="var(--border)" strokeDasharray="4 4" transform={`rotate(${(yaw * 180) / Math.PI} ${cx} ${cy})`} />
        <ellipse cx={cx} cy={cy} rx={R * Math.abs(Math.cos(pitch))} ry={R * 0.28} fill="none" stroke="var(--border)" strokeDasharray="3 5" />
        {axes.map((axis) => {
          const s = scale(axis.p);
          return (
            <g key={axis.label}>
              <line x1={cx} y1={cy} x2={s.x} y2={s.y} stroke={axis.color} strokeWidth={1.2} opacity={0.7} />
              <text x={s.x + 4} y={s.y + 3} fontSize={10} fill={axis.color}>{axis.label}</text>
            </g>
          );
        })}
        <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="var(--primary)" strokeWidth={3} markerEnd="url(#arrow-bloch)" />
        <circle cx={cx} cy={cy} r={2.5} fill="var(--text)" />
      </svg>
      <div className="mono" style={{ textAlign: 'center', fontSize: 10, color: 'var(--text-2)' }}>
        x={bloch.x.toFixed(3)} y={bloch.y.toFixed(3)} z={bloch.z.toFixed(3)} · |r|={bloch.r.toFixed(3)}
      </div>
      {mixed && (
        <div className="card-hint" style={{ color: 'var(--warning)', textAlign: 'center', marginTop: 6 }}>
          |r| &lt; 1 · 该比特已与其他比特纠缠（约化态为混态）
        </div>
      )}
    </div>
  );
}
