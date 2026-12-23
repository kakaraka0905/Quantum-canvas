import type { GateCell } from '../../core/circuit';
import { formatAngle } from '../../core/qasm';
import { dragItem, dragPayload } from '../../hooks/useDragGate';
import type { GridPos } from '../../store/useCircuitStore';
import { GATE_LABELS, gateColor } from './gateMeta';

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

  return (
    <span
      className={`gate-chip ${selected ? 'selected' : ''} ${cell.role === 'target' ? 'swap-target' : ''}`}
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
      onClick={(event) => { event.stopPropagation(); onSelect(); }}
      onDoubleClick={(event) => { event.stopPropagation(); onRemove(); }}
      title={`${label}${cell.param === undefined ? '' : `(${formatAngle(cell.param)})`} · 双击删除`}
      aria-label={label}
    >
      {cell.role === 'target' ? <span className="swap-mark">×</span> : label}
      {cell.param !== undefined && <span className="param-tag">{formatAngle(cell.param)}</span>}
    </span>
  );
}
