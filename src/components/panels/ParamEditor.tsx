import { SlidersHorizontal } from 'lucide-react';
import { isParameterized } from '../../core/matrices';
import { formatAngle } from '../../core/qasm';
import { useCircuitStore } from '../../store/useCircuitStore';
import { parseAngle } from '../../examples/builder';

export function ParamEditor() {
  const circuit = useCircuitStore((state) => state.circuit);
  const selected = useCircuitStore((state) => state.selected);
  const setParam = useCircuitStore((state) => state.setParam);
  const setInitialState = useCircuitStore((state) => state.setInitialState);
  const cell = selected ? circuit.cols[selected.col]?.[selected.wire] : null;
  const paramCell = cell?.kind === 'gate' && isParameterized(cell.op) ? cell : null;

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
            onChange={(event) => setParam(selected.col, selected.wire, Number(event.target.value))}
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
      ) : (
        <div className="param-editor subtle" style={{ fontSize: 11 }}>
          选中 RX / RY / RZ / P 门后可在此调整角度。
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
