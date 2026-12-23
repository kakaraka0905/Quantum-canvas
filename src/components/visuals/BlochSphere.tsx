import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { BlochVector } from '../../core/observables';

interface Vec3 { x: number; y: number; z: number }
interface Proj { x: number; y: number; depth: number }

const DEFAULT_YAW = 0.55;
const DEFAULT_PITCH = 0.28;

function project(x: number, y: number, z: number, yaw: number, pitch: number): Proj {
  const xr = x * Math.cos(yaw) - y * Math.sin(yaw);
  const yr = x * Math.sin(yaw) + y * Math.cos(yaw);
  const zr = yr * Math.sin(pitch) + z * Math.cos(pitch);
  return { x: xr, y: -zr, depth: yr * Math.cos(pitch) - z * Math.sin(pitch) };
}

function splitCirclePaths(
  sampler: (t: number) => Vec3,
  yaw: number,
  pitch: number,
  cx: number,
  cy: number,
  R: number,
  steps = 72,
): { front: string[]; back: string[] } {
  const front: string[] = [];
  const back: string[] = [];
  let prev = project(sampler(0).x, sampler(0).y, sampler(0).z, yaw, pitch);
  for (let i = 1; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const p3 = sampler(t);
    const curr = project(p3.x, p3.y, p3.z, yaw, pitch);
    const seg = `M ${(cx + prev.x * R).toFixed(2)} ${(cy + prev.y * R).toFixed(2)} L ${(cx + curr.x * R).toFixed(2)} ${(cy + curr.y * R).toFixed(2)}`;
    if ((prev.depth + curr.depth) / 2 >= 0) front.push(seg);
    else back.push(seg);
    prev = curr;
  }
  return { front, back };
}

function slerpPoints(a: BlochVector, b: BlochVector, segments = 10): Vec3[] {
  const na = a.r || 1;
  const nb = b.r || 1;
  const ax = a.x / na, ay = a.y / na, az = a.z / na;
  const bx = b.x / nb, by = b.y / nb, bz = b.z / nb;
  const dot = Math.max(-1, Math.min(1, ax * bx + ay * by + az * bz));
  const omega = Math.acos(dot);
  const out: Vec3[] = [];
  if (omega < 1e-4) return [{ x: b.x, y: b.y, z: b.z }];
  const sinO = Math.sin(omega);
  for (let i = 1; i <= segments; i += 1) {
    const t = i / segments;
    let x: number, y: number, z: number;
    if (sinO < 1e-3) {
      x = ax * (1 - t) + bx * t;
      y = ay * (1 - t) + by * t;
      z = az * (1 - t) + bz * t;
      const len = Math.sqrt(x * x + y * y + z * z) || 1;
      x /= len; y /= len; z /= len;
    } else {
      const k0 = Math.sin((1 - t) * omega) / sinO;
      const k1 = Math.sin(t * omega) / sinO;
      x = k0 * ax + k1 * bx;
      y = k0 * ay + k1 * by;
      z = k0 * az + k1 * bz;
    }
    out.push({ x, y, z });
  }
  return out;
}

const POLES: { label: string; pos: Vec3; color: string }[] = [
  { label: '|0⟩', pos: { x: 0, y: 0, z: 1 }, color: 'var(--gate-display)' },
  { label: '|1⟩', pos: { x: 0, y: 0, z: -1 }, color: 'var(--gate-display)' },
  { label: '|+⟩', pos: { x: 1, y: 0, z: 0 }, color: 'var(--gate-rotate)' },
  { label: '|-⟩', pos: { x: -1, y: 0, z: 0 }, color: 'var(--gate-rotate)' },
  { label: '|+i⟩', pos: { x: 0, y: 1, z: 0 }, color: 'var(--success)' },
  { label: '|-i⟩', pos: { x: 0, y: -1, z: 0 }, color: 'var(--success)' },
];

export function BlochSphere({ qubit, bloch, trajectory }: {
  qubit: number;
  bloch: BlochVector;
  trajectory?: BlochVector[];
}) {
  const [yaw, setYaw] = useState(DEFAULT_YAW);
  const [pitch, setPitch] = useState(DEFAULT_PITCH);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const size = 232;
  const cx = size / 2;
  const cy = size / 2;
  const R = 80;
  const scale = (v: { x: number; y: number }) => ({ x: cx + v.x * R, y: cy + v.y * R });

  const eq = splitCirclePaths((t) => ({ x: Math.cos(t), y: Math.sin(t), z: 0 }), yaw, pitch, cx, cy, R);
  const mXZ = splitCirclePaths((t) => ({ x: Math.cos(t), y: 0, z: Math.sin(t) }), yaw, pitch, cx, cy, R, 56);
  const mYZ = splitCirclePaths((t) => ({ x: 0, y: Math.cos(t), z: Math.sin(t) }), yaw, pitch, cx, cy, R, 56);

  const axisPairs: { pos: Vec3; neg: Vec3; color: string }[] = [
    { pos: { x: 1, y: 0, z: 0 }, neg: { x: -1, y: 0, z: 0 }, color: 'var(--gate-rotate)' },
    { pos: { x: 0, y: 1, z: 0 }, neg: { x: 0, y: -1, z: 0 }, color: 'var(--success)' },
    { pos: { x: 0, y: 0, z: 1 }, neg: { x: 0, y: 0, z: -1 }, color: 'var(--gate-display)' },
  ];

  const vector = project(bloch.x, bloch.y, bloch.z, yaw, pitch);
  const end = scale(vector);
  const eqProj = scale(project(bloch.x, bloch.y, 0, yaw, pitch));
  const mixed = bloch.r < 0.95;

  const solidSegs: string[] = [];
  const dashedSegs: string[] = [];
  const trajDots: { x: number; y: number; key: number }[] = [];
  if (trajectory && trajectory.length > 1) {
    for (let i = 0; i < trajectory.length - 1; i += 1) {
      const a = trajectory[i];
      const b = trajectory[i + 1];
      const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (dist < 1e-4) continue;
      if (a.r > 0.92 && b.r > 0.92) {
        const pts = [{ x: a.x, y: a.y, z: a.z }, ...slerpPoints(a, b, 10)];
        const d = pts.map((pt, idx) => {
          const s = scale(project(pt.x, pt.y, pt.z, yaw, pitch));
          return `${idx === 0 ? 'M' : 'L'} ${s.x.toFixed(2)} ${s.y.toFixed(2)}`;
        }).join(' ');
        solidSegs.push(d);
      } else {
        const sa = scale(project(a.x, a.y, a.z, yaw, pitch));
        const sb = scale(project(b.x, b.y, b.z, yaw, pitch));
        dashedSegs.push(`M ${sa.x.toFixed(2)} ${sa.y.toFixed(2)} L ${sb.x.toFixed(2)} ${sb.y.toFixed(2)}`);
      }
    }
    trajectory.slice(0, -1).forEach((pt, idx) => {
      const s = scale(project(pt.x, pt.y, pt.z, yaw, pitch));
      trajDots.push({ x: s.x, y: s.y, key: idx });
    });
  }

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">布洛赫球 · q{qubit}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span className="card-hint">拖拽旋转</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ padding: '2px 6px' }}
            title="重置视角"
            aria-label="重置布洛赫球视角"
            onClick={() => { setYaw(DEFAULT_YAW); setPitch(DEFAULT_PITCH); }}
          >
            <RotateCcw size={12} />
          </button>
        </span>
      </div>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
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
          <radialGradient id={`sphere-fill-${qubit}`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="var(--panel-3)" stopOpacity="0.92" />
            <stop offset="70%" stopColor="var(--panel-2)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--panel)" stopOpacity="0.18" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={R} fill={`url(#sphere-fill-${qubit})`} stroke="var(--border-strong)" strokeWidth={1.1} />

        {/* Back wireframe meridians & equator */}
        <path d={mXZ.back.join(' ')} fill="none" stroke="var(--border)" strokeWidth={0.8} strokeDasharray="3 4" opacity={0.55} />
        <path d={mYZ.back.join(' ')} fill="none" stroke="var(--border)" strokeWidth={0.8} strokeDasharray="3 4" opacity={0.55} />
        <path d={eq.back.join(' ')} fill="none" stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="3 4" opacity={0.55} />

        {/* Full axes */}
        {axisPairs.map((pair, idx) => {
          const a = scale(project(pair.neg.x, pair.neg.y, pair.neg.z, yaw, pitch));
          const b = scale(project(pair.pos.x, pair.pos.y, pair.pos.z, yaw, pitch));
          return (
            <line
              key={idx}
              x1={a.x} y1={a.y} x2={b.x} y2={b.y}
              stroke={pair.color} strokeWidth={1.1} opacity={0.42}
              strokeDasharray="2 3"
            />
          );
        })}

        {/* Front wireframe */}
        <path d={mXZ.front.join(' ')} fill="none" stroke="var(--border)" strokeWidth={0.9} opacity={0.5} />
        <path d={mYZ.front.join(' ')} fill="none" stroke="var(--border)" strokeWidth={0.9} opacity={0.5} />
        <path d={eq.front.join(' ')} fill="none" stroke="var(--border-strong)" strokeWidth={1.2} opacity={0.85} />

        {/* Evolution trajectory */}
        {(solidSegs.length > 0 || dashedSegs.length > 0) && (
          <g data-bloch-trajectory>
            {solidSegs.map((d, i) => (
              <path key={`s-${i}`} d={d} fill="none" stroke="var(--gate-control)" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
            ))}
            {dashedSegs.map((d, i) => (
              <path key={`d-${i}`} d={d} fill="none" stroke="var(--warning)" strokeWidth={1.8} strokeDasharray="3 3" opacity={0.85} />
            ))}
            {trajDots.map((dot) => (
              <circle key={dot.key} cx={dot.x} cy={dot.y} r={2.6} fill="var(--gate-control)" stroke="var(--panel)" strokeWidth={1} opacity={0.8} />
            ))}
          </g>
        )}

        {/* Projection guides */}
        {bloch.r > 0.05 && (
          <g opacity={0.55}>
            <line x1={cx} y1={cy} x2={eqProj.x} y2={eqProj.y} stroke="var(--text-3)" strokeWidth={1} strokeDasharray="3 3" />
            <line x1={end.x} y1={end.y} x2={eqProj.x} y2={eqProj.y} stroke="var(--text-3)" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={eqProj.x} cy={eqProj.y} r={2} fill="var(--text-3)" />
          </g>
        )}

        {/* Bloch vector */}
        <line
          x1={cx} y1={cy} x2={end.x} y2={end.y}
          stroke={mixed ? 'var(--warning)' : 'var(--primary)'}
          strokeWidth={3} strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r={2.8} fill="var(--text-2)" />
        <circle
          cx={end.x} cy={end.y} r={4.2}
          fill={mixed ? 'var(--warning)' : 'var(--primary)'}
          stroke="var(--panel)" strokeWidth={1.4}
        />

        {/* Cardinal pole labels */}
        {POLES.map((pole) => {
          const p = project(pole.pos.x * 1.18, pole.pos.y * 1.18, pole.pos.z * 1.18, yaw, pitch);
          const s = scale(p);
          return (
            <text
              key={pole.label}
              x={s.x}
              y={s.y + 3.5}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={600}
              fill={pole.color}
              opacity={p.depth >= 0 ? 0.95 : 0.42}
              className="mono"
            >
              {pole.label}
            </text>
          );
        })}
      </svg>
      <div className="mono" style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-2)' }}>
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
