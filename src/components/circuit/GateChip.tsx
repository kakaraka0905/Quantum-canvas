import type { GateCell } from '../../core/circuit';
import { formatAngle } from '../../core/qasm';
import { dragItem, dragPayload } from '../../hooks/useDragGate';
import { useCircuitStore, type GridPos } from '../../store/useCircuitStore';
import { GATE_LABELS, gateColor } from './gateMeta';

function DialFace({ label, angle, color }: { label: string; angle: number; color: string }) {
  const size = 38;
  const c = size / 2;
  const r = 15.5;
  const startA = -Math.PI / 2;
  const twoPi = Math.PI * 2;
  const clamped = Math.max(-twoPi, Math.min(twoPi, angle));
  const endA = startA + clamped;
  const sx = c + r * Math.cos(startA);
  const sy = c + r * Math.sin(startA);
  const ex = c + r * Math.cos(endA);
  const ey = c + r * Math.sin(endA);
  const isFull = Math.abs(clamped) >= twoPi - 1e-4;
  const hasArc = Math.abs(clamped) > 1e-4 && !isFull;
  const largeArc = Math.abs(clamped) > Math.PI ? 1 : 0;
  const sweep = clamped >= 0 ? 1 : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      data-gate-dial
      aria-hidden="true"
      style={{ display: 'block', pointerEvents: 'none' }}
    >
      <circle cx={c} cy={c} r={r} fill="none" stroke="color-mix(in srgb, var(--border-strong) 80%, transparent)" strokeWidth={2.5} />
      {isFull && (
        <circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth={2.5} />
      )}
      {hasArc && (
        <path
          d={`M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweep} ${ex.toFixed(2)} ${ey.toFixed(2)}`}
          fill="none"
          stroke={color}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      )}
      <circle cx={ex} cy={ey} r={2.5} fill={color} />
      <text
        x={c}
        y={c + 3.5}
        textAnchor="middle"
        fontSize={label.length >= 2 ? 9.5 : 11}
        fontWeight={800}
        fill={color}
      >
        {label}
      </text>
    </svg>
  );
}

export function GateChip({
  cell, pos, selected, readOnly, onSelect, onRemove,
}: {
  cell: GateCell;
  pos: GridPos;
  selected: boolean;
  readOnly: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const label = GATE_LABELS[cell.op];
  const color = gateColor(cell.op);
  const setParam = useCircuitStore((state) => state.setParam);

  if (cell.role === 'control') {
    return (
      <span
        className="control-dot"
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
          event.dataTransfer.effectAllowed = 'move';
        }}
        onDragEnd={() => dragItem.clear()}
        onClick={(event) => { event.stopPropagation(); onSelect(); }}
        onDoubleClick={(event) => { event.stopPropagation(); onRemove(); }}
        title={`${label} 控制点 · ${cell.param === undefined ? '' : formatAngle(cell.param)}`}
        aria-label={`${label} 控制点`}
      />
    );
  }

  if (cell.role === 'target' && cell.op !== 'SWAP') {
    const mark = cell.op === 'CZ' ? <span style={{ fontSize: 17, fontWeight: 800, color }}>Z</span> : <span className="target-mark">⊕</span>;
    return (
      <span
        className="gate-chip"
        style={{ width: 30, height: 30, borderRadius: '50%', background: 'transparent', borderColor: color, color }}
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
        onClick={(event) => { event.stopPropagation(); onSelect(); }}
        onDoubleClick={(event) => { event.stopPropagation(); onRemove(); }}
        title={`${label} 目标点`}
        aria-label={`${label} 目标点`}
      >
        {mark}
      </span>
    );
  }

  const isDial = cell.param !== undefined;

  return (
    <span
      className={`gate-chip ${isDial ? 'gate-dial' : ''} ${selected ? 'selected' : ''} ${cell.role === 'target' ? 'swap-target' : ''}`}
      style={{ '--gate-color': color } as React.CSSProperties}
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
        event.dataTransfer.effectAllowed = 'move';
      }}
      onDragEnd={() => dragItem.clear()}
      onWheel={(event) => {
        if (readOnly || cell.param === undefined) return;
        event.preventDefault();
        event.stopPropagation();
        const step = event.shiftKey ? Math.PI / 36 : Math.PI / 12;
        const delta = event.deltaY < 0 ? step : -step;
        setParam(pos.col, pos.wire, cell.param + delta);
      }}
      onClick={(event) => { event.stopPropagation(); onSelect(); }}
      onDoubleClick={(event) => { event.stopPropagation(); onRemove(); }}
      title={isDial ? `${label}(${formatAngle(cell.param ?? 0)}) · 滚轮微调角度 · 双击删除` : `${label} · 双击删除`}
      aria-label={label}
    >
      {isDial
        ? <DialFace label={label} angle={cell.param ?? 0} color={color} />
        : (cell.role === 'target' ? <span className="swap-mark">×</span> : label)}
      {isDial && <span className="param-tag">{formatAngle(cell.param ?? 0)}</span>}
    </span>
  );
}
