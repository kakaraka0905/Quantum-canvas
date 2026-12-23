import { useRef } from 'react';
import { ArrowUpDown, SlidersHorizontal } from 'lucide-react';
import { findGateGroup } from '../../core/circuit';
import { isParameterized } from '../../core/matrices';
import { formatAngle } from '../../core/qasm';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore } from '../../store/useUIStore';
import { parseAngle } from '../../examples/builder';

const MULTI_OPS = ['CNOT', 'CZ', 'SWAP', 'CCX'];

export function ParamEditor() {
  const circuit = useCircuitStore((state) => state.circuit);
  const selected = useCircuitStore((state) => state.selected);
  const setParam = useCircuitStore((state) => state.setParam);
  const flipMultiGate = useCircuitStore((state) => state.flipMultiGate);
  const setMultiGateWires = useCircuitStore((state) => state.setMultiGateWires);
  const setInitialState = useCircuitStore((state) => state.setInitialState);
  const notify = useUIStore((state) => state.notify);
  const draggingRef = useRef(false);

  const cell = selected ? circuit.cols[selected.col]?.[selected.wire] : null;
  const paramCell = cell?.kind === 'gate' && isParameterized(cell.op) ? cell : null;
  const multiCell = cell?.kind === 'gate' && MULTI_OPS.includes(cell.op) ? cell : null;
  const multiGroup = multiCell && selected ? findGateGroup(circuit, selected.col, selected.wire).sort((a, b) => a.wire - b.wire) : [];
  const wireOptions = Array.from({ length: circuit.qubitCount }, (_, i) => i);

  const updateMultiWire = (role: 'control' | 'target', idx: number, newWire: number) => {
    if (!selected || !multiGroup.length) return;
    const controls = multiGroup.filter((entry) => entry.cell.role === 'control').map((entry) => entry.wire);
    const targets = multiGroup.filter((entry) => entry.cell.role === 'target').map((entry) => entry.wire);
    const oldWire = role === 'control' ? controls[idx] : targets[idx];
    if (oldWire === newWire) return;
    const otherCtrlIdx = controls.findIndex((w, i) => w === newWire && !(role === 'control' && i === idx));
    const otherTgtIdx = targets.findIndex((w, i) => w === newWire && !(role === 'target' && i === idx));
    if (otherCtrlIdx !== -1) controls[otherCtrlIdx] = oldWire;
    if (otherTgtIdx !== -1) targets[otherTgtIdx] = oldWire;
    if (role === 'control') controls[idx] = newWire;
    else targets[idx] = newWire;
    if (!setMultiGateWires(selected.col, selected.wire, controls, targets)) {
      notify('该列目标比特已被其他门占用，请先清空该格', 'error');
    }
  };

  const controls = multiGroup.filter((entry) => entry.cell.role === 'control').map((entry) => entry.wire);
  const targets = multiGroup.filter((entry) => entry.cell.role === 'target').map((entry) => entry.wire);

  return (
    <div className="panel-section">
      <h3 className="panel-title"><SlidersHorizontal size={12} style={{ verticalAlign: -2 }} /> 参数与初态</h3>
      {paramCell && selected ? (
        <div className="param-editor">
          <div className="param-row">
            <span className="muted">{paramCell.op} 角度</span>
            <span className="param-value">{formatAngle(paramCell.param ?? 0)}</span>
          </div>
          <input
            type="range"
            aria-label="门角度"
            min={-2 * Math.PI}
            max={2 * Math.PI}
            step={Math.PI / 180}
            value={paramCell.param ?? 0}
            onPointerDown={() => { draggingRef.current = false; }}
            onKeyDown={() => { draggingRef.current = false; }}
            onPointerUp={() => { draggingRef.current = false; }}
            onBlur={() => { draggingRef.current = false; }}
            onChange={(event) => {
              const record = !draggingRef.current;
              draggingRef.current = true;
              setParam(selected.col, selected.wire, Number(event.target.value), { history: record });
            }}
          />
          <div className="param-row" style={{ marginTop: 8, marginBottom: 0 }}>
            <input
              className="number-input"
              aria-label="角度表达式"
              defaultValue={formatAngle(paramCell.param ?? 0)}
              key={`${selected.col}-${selected.wire}-${paramCell.param}`}
              onBlur={(event) => {
                try {
                  const value = parseAngle(event.target.value);
                  if (Number.isFinite(value)) setParam(selected.col, selected.wire, value);
                } catch { /* 输入无效时保留原值 */ }
              }}
            />
            <span className="subtle" style={{ fontSize: 10 }}>支持 pi/2、3*pi/4、0.7</span>
          </div>
        </div>
      ) : multiCell && selected ? (
        <div className="param-editor">
          <div className="param-row">
            <span className="muted">{multiCell.op} 连线</span>
            <span className="param-value">列 {selected.col + 1}</span>
          </div>
          {controls.map((w, idx) => (
            <div key={`c-${idx}`} className="param-row" style={{ marginBottom: 6 }}>
              <span className="subtle">{controls.length > 1 ? `控制点 ${idx + 1}` : '控制点'}</span>
              <select
                className="number-input"
                aria-label={`控制点 ${idx + 1} 比特`}
                value={w}
                onChange={(event) => updateMultiWire('control', idx, Number(event.target.value))}
              >
                {wireOptions.map((wire) => <option key={wire} value={wire}>q{wire}</option>)}
              </select>
            </div>
          ))}
          {targets.map((w, idx) => (
            <div key={`t-${idx}`} className="param-row" style={{ marginBottom: 6 }}>
              <span className="subtle">{targets.length > 1 ? `目标点 ${idx + 1}` : '目标点'}</span>
              <select
                className="number-input"
                aria-label={`目标点 ${idx + 1} 比特`}
                value={w}
                onChange={(event) => updateMultiWire('target', idx, Number(event.target.value))}
              >
                {wireOptions.map((wire) => <option key={wire} value={wire}>q{wire}</option>)}
              </select>
            </div>
          ))}
          {multiCell.op !== 'SWAP' && (
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%', marginTop: 4 }}
              onClick={() => flipMultiGate(selected.col, selected.wire)}
            >
              <ArrowUpDown size={12} /> 翻转控制 / 目标
            </button>
          )}
        </div>
      ) : (
        <div className="param-editor subtle" style={{ fontSize: 11 }}>
          选中 RX / RY / RZ / P 可调整角度，选中多比特门（CNOT / CZ / SWAP / CCX）可调整连线或翻转。
        </div>
      )}
      <div className="param-editor" style={{ marginTop: 9 }}>
        <div className="param-row">
          <span className="muted">初态（q0…qn）</span>
          <span className="param-value mono">{circuit.initialState ?? '0'.repeat(circuit.qubitCount)}</span>
        </div>
        <input
          className="number-input"
          style={{ width: '100%' }}
          aria-label="初始态"
          defaultValue={circuit.initialState ?? '0'.repeat(circuit.qubitCount)}
          key={`init-${circuit.qubitCount}-${circuit.initialState}`}
          onBlur={(event) => setInitialState(event.target.value.trim())}
          maxLength={circuit.qubitCount}
        />
        <div className="subtle" style={{ fontSize: 10, marginTop: 6 }}>只接受 0/1，长度须等于比特数。</div>
      </div>
    </div>
  );
}
