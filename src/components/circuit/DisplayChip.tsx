import { useState } from 'react';
import type { DisplayCell } from '../../core/circuit';
import { basisLabel, blochVector, hueOfPhase, marginalProbability, phaseOf, reducedDensityMatrix } from '../../core/observables';
import type { StepState } from '../../core/simulator';
import { dragItem, dragPayload } from '../../hooks/useDragGate';
import type { GridPos } from '../../store/useCircuitStore';

function MiniVisual({ kind, step, qubitCount, wire }: {
  kind: DisplayCell['displayKind'];
  step: StepState;
  qubitCount: number;
  wire: number;
}) {
  if (kind === 'Chance') {
    const [, p1] = marginalProbability(step.probabilities, qubitCount, wire);
    const pct = Math.max(0, Math.min(1, p1));
    return (
      <span className="mini-chance">
        <span className="mini-chance-bar">
          <span style={{ height: `${pct * 100}%` }} />
        </span>
        <span className="mono" style={{ fontSize: 9 }}>{(pct * 100).toFixed(0)}%</span>
      </span>
    );
  }
  if (kind === 'Bloch') {
    const b = blochVector(step.re, step.im, qubitCount, wire);
    const r = 10;
    const dx = b.x * r;
    const dz = -b.z * r;
    const entangled = b.r < 0.95;
    return (
      <svg width={28} height={28} viewBox="0 0 28 28" aria-hidden="true">
        <circle
          cx={14} cy={14} r={r}
          fill="var(--panel-3)"
          stroke={entangled ? 'var(--warning)' : 'var(--gate-display)'}
          strokeDasharray={entangled ? '2 2' : undefined}
          strokeWidth={1.2}
        />
        <ellipse cx={14} cy={14} rx={r} ry={3.2} fill="none" stroke="var(--border)" strokeWidth={0.8} />
        <line x1={14} y1={14} x2={14 + dx} y2={14 + dz} stroke={entangled ? 'var(--warning)' : 'var(--primary)'} strokeWidth={1.6} />
        <circle cx={14 + dx} cy={14 + dz} r={2.2} fill={entangled ? 'var(--warning)' : 'var(--primary)'} />
      </svg>
    );
  }
  if (kind === 'Phase') {
    const phase = phaseOf(step.re, step.im, qubitCount, wire);
    const hue = hueOfPhase(phase);
    const tx = 14 + Math.cos(phase) * 8;
    const ty = 14 - Math.sin(phase) * 8;
    return (
      <svg width={28} height={28} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx={14} cy={14} r={10} fill="var(--panel-3)" stroke={`hsl(${hue} 78% 58%)`} strokeWidth={1.5} />
        <line x1={14} y1={14} x2={tx} y2={ty} stroke={`hsl(${hue} 88% 64%)`} strokeWidth={1.8} strokeLinecap="round" />
        <circle cx={14} cy={14} r={1.6} fill="var(--text)" />
      </svg>
    );
  }
  if (kind === 'Amps') {
    const count = Math.min(4, step.re.length);
    return (
      <svg width={28} height={28} viewBox="0 0 28 28" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => {
          const re = step.re[i];
          const im = step.im[i];
          const mag = Math.min(1, Math.hypot(re, im));
          const hue = hueOfPhase(Math.atan2(im, re));
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 3 + col * 12;
          const y = 3 + row * 12;
          const size = Math.max(2, mag * 10);
          return (
            <g key={i}>
              <rect x={x} y={y} width={10} height={10} rx={2} fill="var(--panel-3)" stroke="var(--border)" strokeWidth={0.7} />
              {mag > 1e-3 && (
                <rect
                  x={x + (10 - size) / 2}
                  y={y + (10 - size) / 2}
                  width={size}
                  height={size}
                  rx={1.5}
                  fill={`hsl(${hue} 80% 60%)`}
                  opacity={0.35 + mag * 0.65}
                />
              )}
            </g>
          );
        })}
      </svg>
    );
  }
  const rho = reducedDensityMatrix(step.re, step.im, qubitCount, wire);
  const coh = Math.min(1, Math.hypot(rho.r01.re, rho.r01.im) * 2);
  const cells = [
    { x: 3, y: 3, v: rho.r00, color: 'var(--gate-display)' },
    { x: 15, y: 3, v: coh, color: 'var(--gate-phase)' },
    { x: 3, y: 15, v: coh, color: 'var(--gate-phase)' },
    { x: 15, y: 15, v: rho.r11, color: 'var(--gate-display)' },
  ];
  return (
    <svg width={28} height={28} viewBox="0 0 28 28" aria-hidden="true">
      {cells.map((c, idx) => (
        <g key={idx}>
          <rect x={c.x} y={c.y} width={10} height={10} rx={2} fill="var(--panel-3)" stroke={rho.purity < 0.99 ? 'var(--warning)' : 'var(--border)'} strokeWidth={0.7} />
          <rect x={c.x} y={c.y} width={10} height={10} rx={2} fill={c.color} opacity={Math.max(0.06, Math.min(1, c.v))} />
        </g>
      ))}
    </svg>
  );
}

function Preview({ kind, step, qubitCount, wire }: { kind: DisplayCell['displayKind']; step: StepState; qubitCount: number; wire: number }) {
  if (kind === 'Chance') {
    const entries = step.probabilities
      .map((p, i) => ({ p, i }))
      .sort((a, b) => b.p - a.p)
      .slice(0, 4);
    return <>{entries.map(({ p, i }) => (
      <div key={i} className="prob-row">
        <span className="prob-label">{basisLabel(i, qubitCount)}</span>
        <span className="prob-bar-bg"><span className="prob-bar" style={{ width: `${Math.max(0, p) * 100}%` }} /></span>
        <span className="prob-value">{(p * 100).toFixed(1)}%</span>
      </div>
    ))}</>;
  }
  if (kind === 'Amps') {
    return <>{step.probabilities.slice(0, 4).map((_p, i) => (
      <div key={i} className="mono" style={{ fontSize: 10.5, color: 'var(--text-2)' }}>
        {basisLabel(i, qubitCount)} {step.re[i].toFixed(3)}{step.im[i] >= 0 ? '+' : ''}{step.im[i].toFixed(3)}i
      </div>
    ))}</>;
  }
  if (kind === 'Phase') {
    return <div className="mono" style={{ fontSize: 10.5 }}>
      {Array.from({ length: qubitCount }, (_, w) => {
        const phase = phaseOf(step.re, step.im, qubitCount, w);
        return <div key={w} style={{ color: `hsl(${hueOfPhase(phase)} 80% 62%)` }}>q{w}: {(phase * 180 / Math.PI).toFixed(0)}°</div>;
      })}
    </div>;
  }
  if (kind === 'Bloch') {
    return <div className="mono" style={{ fontSize: 10.5 }}>
      {Array.from({ length: qubitCount }, (_, w) => {
        const b = blochVector(step.re, step.im, qubitCount, w);
        return <div key={w}>q{w}: |r|={b.r.toFixed(3)} ({b.x.toFixed(2)}, {b.y.toFixed(2)}, {b.z.toFixed(2)})</div>;
      })}
    </div>;
  }
  const rho = reducedDensityMatrix(step.re, step.im, qubitCount, wire);
  const fmt = (re: number, im: number) => `${re.toFixed(3)}${im >= 0 ? '+' : ''}${im.toFixed(3)}i`;
  return (
    <div className="mono" style={{ fontSize: 10.5, lineHeight: 1.7 }}>
      <div className="subtle" style={{ marginBottom: 2 }}>q{wire} 约化密度矩阵 ρ</div>
      <div>ρ₀₀ = {rho.r00.toFixed(3)} · ρ₀₁ = {fmt(rho.r01.re, rho.r01.im)}</div>
      <div>ρ₁₀ = {fmt(rho.r10.re, rho.r10.im)} · ρ₁₁ = {rho.r11.toFixed(3)}</div>
      <div style={{ color: rho.purity < 0.99 ? 'var(--warning)' : 'var(--success)', marginTop: 2 }}>
        纯度 Tr(ρ²) = {rho.purity.toFixed(3)}
      </div>
    </div>
  );
}

export function DisplayChip({
  cell, pos, step, qubitCount, readOnly, onSelect, onRemove,
}: {
  cell: DisplayCell;
  pos: GridPos;
  step: StepState;
  qubitCount: number;
  readOnly: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <span
        className="display-chip"
        draggable={!readOnly}
        onPointerDown={(event) => {
          if (!readOnly && event.button === 0) {
            event.preventDefault();
            dragItem.startPointer({ type: 'move', from: pos });
          }
        }}
        onDragStart={(event) => {
          dragItem.set({ type: 'move', from: pos });
          event.dataTransfer.setData('application/x-quantum-canvas', dragPayload({ type: 'move', from: pos }));
          event.dataTransfer.setData('text/plain', dragPayload({ type: 'move', from: pos }));
        }}
        onDragEnd={() => dragItem.clear()}
        onClick={(event) => { event.stopPropagation(); onSelect(); setOpen((v) => !v); }}
        onDoubleClick={(event) => { event.stopPropagation(); onRemove(); }}
        title={`${cell.displayKind} · 显示第 ${pos.col + 1} 列之后的态 · 点击查看详情 · 双击删除`}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => { if (event.key === 'Enter') setOpen((v) => !v); }}
      >
        <MiniVisual kind={cell.displayKind} step={step} qubitCount={qubitCount} wire={pos.wire} />
        <small>{cell.displayKind}</small>
      </span>
      {open && (
        <span className="display-popover" onClick={(event) => event.stopPropagation()}>
          <span className="card-title">列 {pos.col + 1} · {cell.displayKind}</span>
          <span style={{ display: 'block', marginTop: 7 }}><Preview kind={cell.displayKind} step={step} qubitCount={qubitCount} wire={pos.wire} /></span>
        </span>
      )}
    </span>
  );
}
