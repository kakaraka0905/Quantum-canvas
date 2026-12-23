import type { DisplayKind, GateOp } from '../../core/circuit';
import { dragItem, dragPayload } from '../../hooks/useDragGate';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore } from '../../store/useUIStore';
import { GATE_LABELS, gateColor } from '../circuit/gateMeta';

const SINGLE: GateOp[] = ['H', 'X', 'Y', 'Z', 'S', 'T', 'SDG', 'TDG', 'I'];
const PARAM: GateOp[] = ['RX', 'RY', 'RZ', 'P'];
const MULTI: GateOp[] = ['CNOT', 'CZ', 'SWAP', 'CCX'];
const DISPLAYS: { kind: DisplayKind; label: string; glyph: string }[] = [
  { kind: 'Chance', label: '概率', glyph: 'P' },
  { kind: 'Bloch', label: '布洛赫', glyph: 'B' },
  { kind: 'Amps', label: '振幅', glyph: 'A' },
  { kind: 'Phase', label: '相位', glyph: 'φ' },
  { kind: 'Density', label: '密度', glyph: 'ρ' },
];

export function GatePalette({ readOnly }: { readOnly: boolean }) {
  const selected = useCircuitStore((state) => state.selected);
  const placeGate = useCircuitStore((state) => state.placeGate);
  const placeDisplay = useCircuitStore((state) => state.placeDisplay);
  const notify = useUIStore((state) => state.notify);

  const clickGate = (op: GateOp) => {
    if (readOnly) { notify('窄屏为演示只读模式，无法编辑', 'error'); return; }
    if (!selected) { notify('先点选画布上的一个格子，再点击门即可放置', 'info'); return; }
    if (!placeGate(selected.col, selected.wire, op)) notify('这个位置放不下该门', 'error');
  };

  const clickDisplay = (kind: DisplayKind) => {
    if (readOnly) { notify('窄屏为演示只读模式，无法编辑', 'error'); return; }
    if (!selected) { notify('先点选画布上的一个格子', 'info'); return; }
    if (!placeDisplay(selected.col, selected.wire, kind)) notify('显示工具放置失败', 'error');
  };

  const gateItem = (op: GateOp) => (
    <button
      key={op}
      type="button"
      className="gate-item"
      style={{ '--gate-color': gateColor(op) } as React.CSSProperties}
      draggable={!readOnly}
      onPointerDown={(event) => {
        if (!readOnly && event.button === 0) {
          event.preventDefault();
          dragItem.startPointer({ type: 'gate', op });
        }
      }}
      onDragStart={(event) => {
        dragItem.set({ type: 'gate', op });
        event.dataTransfer.setData('application/x-quantum-canvas', dragPayload({ type: 'gate', op }));
        event.dataTransfer.setData('text/plain', dragPayload({ type: 'gate', op }));
        event.dataTransfer.effectAllowed = 'copy';
      }}
      onDragEnd={() => dragItem.clear()}
      onClick={() => clickGate(op)}
      title={`${GATE_LABELS[op]} · 拖到画布，或选中格子后点击`}
    >
      <span className="glyph">{GATE_LABELS[op]}</span>
      <span className="label">{op}</span>
    </button>
  );

  return (
    <>
      <div className="panel-section">
        <div className="panel-section-header">
          <h3 className="panel-title">单比特门</h3>
          <span className="subtle" style={{ fontSize: 10 }}>紫色</span>
        </div>
        <div className="gate-grid">{SINGLE.map(gateItem)}</div>
      </div>
      <div className="panel-section">
        <div className="panel-section-header">
          <h3 className="panel-title">旋转 / 相位门</h3>
          <span className="subtle" style={{ fontSize: 10 }}>点击后可改参数</span>
        </div>
        <div className="gate-grid">{PARAM.map(gateItem)}</div>
      </div>
      <div className="panel-section">
        <div className="panel-section-header">
          <h3 className="panel-title">多比特门</h3>
          <span className="subtle" style={{ fontSize: 10 }}>自动成组</span>
        </div>
        <div className="gate-grid">{MULTI.map(gateItem)}</div>
      </div>
      <div className="panel-section">
        <div className="panel-section-header">
          <h3 className="panel-title">内联显示</h3>
          <span className="subtle" style={{ fontSize: 10 }}>Quirk 风格</span>
        </div>
        <div className="gate-grid">
          {DISPLAYS.map(({ kind, label, glyph }) => (
            <button
              key={kind}
              type="button"
              className="gate-item"
              style={{ '--gate-color': 'var(--gate-display)' } as React.CSSProperties}
              draggable={!readOnly}
              onPointerDown={(event) => {
                if (!readOnly && event.button === 0) {
                  event.preventDefault();
                  dragItem.startPointer({ type: 'display', kind });
                }
              }}
              onDragStart={(event) => {
                dragItem.set({ type: 'display', kind });
                event.dataTransfer.setData('application/x-quantum-canvas', dragPayload({ type: 'display', kind }));
                event.dataTransfer.setData('text/plain', dragPayload({ type: 'display', kind }));
              }}
              onDragEnd={() => dragItem.clear()}
              onClick={() => clickDisplay(kind)}
              title={`${label} · 显示该列之后的态`}
            >
              <span className="glyph">{glyph}</span>
              <span className="label">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
