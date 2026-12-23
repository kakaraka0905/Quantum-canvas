import { useState } from 'react';
import type { DisplayCell } from '../../core/circuit';
import { basisLabel, hueOfPhase } from '../../core/observables';
import type { StepState } from '../../core/simulator';
import { dragItem, dragPayload } from '../../hooks/useDragGate';
import type { GridPos } from '../../store/useCircuitStore';

const SHORT: Record<DisplayCell['displayKind'], string> = {
  Chance: 'P', Bloch: 'B', Amps: 'A', Phase: 'φ', Density: 'ρ',
};

function Preview({ kind, step, qubitCount }: { kind: DisplayCell['displayKind']; step: StepState; qubitCount: number }) {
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
      {Array.from({ length: qubitCount }, (_, wire) => {
        const stride = 2 ** (qubitCount - 1 - wire);
        let r01re = 0, r01im = 0;
        for (let i = 0; i < step.re.length; i += 2 * stride) {
          for (let j = 0; j < stride; j += 1) {
            const i0 = i + j, i1 = i0 + stride;
            r01re += step.re[i0] * step.re[i1] + step.im[i0] * step.im[i1];
            r01im += step.im[i0] * step.re[i1] - step.re[i0] * step.im[i1];
          }
        }
        const phase = -Math.atan2(r01im, r01re);
        return <div key={wire} style={{ color: `hsl(${hueOfPhase(phase)} 80% 62%)` }}>q{wire}: {(phase * 180 / Math.PI).toFixed(0)}°</div>;
      })}
    </div>;
  }
  if (kind === 'Bloch') {
    return <div className="mono" style={{ fontSize: 10 }}>
      {Array.from({ length: qubitCount }, (_, wire) => {
        const stride = 2 ** (qubitCount - 1 - wire);
        let r01re = 0, r01im = 0, p0 = 0, p1 = 0;
        for (let i = 0; i < step.re.length; i += 2 * stride) {
          for (let j = 0; j < stride; j += 1) {
            const i0 = i + j, i1 = i0 + stride;
            p0 += step.probabilities[i0]; p1 += step.probabilities[i1];
            r01re += step.re[i0] * step.re[i1] + step.im[i0] * step.im[i1];
            r01im += step.im[i0] * step.re[i1] - step.re[i0] * step.im[i1];
          }
        }
        const x = 2 * r01re, y = -2 * r01im, z = p0 - p1;
        return <div key={wire}>q{wire}: |r|={Math.sqrt(x * x + y * y + z * z).toFixed(3)}</div>;
      })}
    </div>;
  }
  return <div className="mono" style={{ fontSize: 10 }}>ρ₀₀={step.probabilities[0].toFixed(3)}<br />ρ₁₁={step.probabilities[Math.min(1, step.probabilities.length - 1)].toFixed(3)}</div>;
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
          <span style={{ display: 'block', marginTop: 7 }}><Preview kind={cell.displayKind} step={step} qubitCount={qubitCount} /></span>
        </span>
      )}
    </span>
  );
}
