import { useState } from 'react';
import type { DisplayCell } from '../../core/circuit';
import { basisLabel, blochVector, hueOfPhase, phaseOf, reducedDensityMatrix } from '../../core/observables';
import type { StepState } from '../../core/simulator';
import { dragItem, dragPayload } from '../../hooks/useDragGate';
import type { GridPos } from '../../store/useCircuitStore';

const SHORT: Record<DisplayCell['displayKind'], string> = {
  Chance: 'P', Bloch: 'B', Amps: 'A', Phase: 'φ', Density: 'ρ',
};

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
      <div key={i} className="mono" style={{ fontSize: 10, color: 'var(--text-2)' }}>
        {basisLabel(i, qubitCount)} {step.re[i].toFixed(3)}{step.im[i] >= 0 ? '+' : ''}{step.im[i].toFixed(3)}i
      </div>
    ))}</>;
  }
  if (kind === 'Phase') {
    return <div className="mono" style={{ fontSize: 10 }}>
      {Array.from({ length: qubitCount }, (_, w) => {
        const phase = phaseOf(step.re, step.im, qubitCount, w);
        return <div key={w} style={{ color: `hsl(${hueOfPhase(phase)} 80% 62%)` }}>q{w}: {(phase * 180 / Math.PI).toFixed(0)}°</div>;
      })}
    </div>;
  }
  if (kind === 'Bloch') {
    return <div className="mono" style={{ fontSize: 10 }}>
      {Array.from({ length: qubitCount }, (_, w) => {
        const b = blochVector(step.re, step.im, qubitCount, w);
        return <div key={w}>q{w}: |r|={b.r.toFixed(3)} ({b.x.toFixed(2)}, {b.y.toFixed(2)}, {b.z.toFixed(2)})</div>;
      })}
    </div>;
  }
  const rho = reducedDensityMatrix(step.re, step.im, qubitCount, wire);
  const fmt = (re: number, im: number) => `${re.toFixed(3)}${im >= 0 ? '+' : ''}${im.toFixed(3)}i`;
  return (
    <div className="mono" style={{ fontSize: 10, lineHeight: 1.7 }}>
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
        title={`${cell.displayKind} · 显示第 ${pos.col + 1} 列之后的态 · 双击删除`}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => { if (event.key === 'Enter') setOpen((v) => !v); }}
      >
        <b>{SHORT[cell.displayKind]}</b>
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
