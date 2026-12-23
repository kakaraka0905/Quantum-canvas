import { Table2 } from 'lucide-react';
import { abs, arg } from '../../core/complex';
import { basisLabel, hueOfPhase } from '../../core/observables';
import type { SimulationResult } from '../../core/simulator';
import { useCircuitStore } from '../../store/useCircuitStore';

export function AmplitudeTable({ simulation }: { simulation: SimulationResult }) {
  const stepCursor = useCircuitStore((state) => state.stepCursor);
  const qubitCount = useCircuitStore((state) => state.circuit.qubitCount);
  const step = simulation.steps[Math.min(stepCursor, simulation.steps.length - 1)];
  const rows = Array.from({ length: Math.min(16, step.re.length) }, (_, index) => {
    const re = Math.abs(step.re[index]) < 1e-9 ? 0 : step.re[index];
    const im = Math.abs(step.im[index]) < 1e-9 ? 0 : step.im[index];
    return {
      index,
      re,
      im,
      mag: abs({ re, im }),
      phase: arg({ re, im }),
    };
  }).filter((row) => row.mag > 1e-9 || row.index < 4);

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title"><Table2 size={13} style={{ verticalAlign: -2, marginRight: 5 }} />振幅表</span>
        <span className="card-hint">复数 = 模长 × 相位</span>
      </div>
      <table className="amp-table">
        <thead><tr><th>基态</th><th>实部</th><th>虚部</th><th>|α|</th><th>相位</th></tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.index}>
              <td>{basisLabel(row.index, qubitCount)}</td>
              <td>{row.re.toFixed(3)}</td>
              <td>{row.im >= 0 ? '+' : ''}{row.im.toFixed(3)}i</td>
              <td>{row.mag.toFixed(3)}</td>
              <td>
                {row.mag < 1e-9 ? '—' : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <svg width={20} height={20} viewBox="0 0 20 20" aria-hidden="true" style={{ flex: 'none' }}>
                      <circle cx={10} cy={10} r={8.5} fill="var(--panel-3)" stroke="var(--border)" strokeWidth={1} />
                      <circle
                        cx={10}
                        cy={10}
                        r={Math.max(1.5, row.mag * 8)}
                        fill={`hsl(${hueOfPhase(row.phase)} 80% 58% / 0.28)`}
                        stroke={`hsl(${hueOfPhase(row.phase)} 80% 60%)`}
                        strokeWidth={1.2}
                      />
                      <line
                        x1={10}
                        y1={10}
                        x2={10 + Math.cos(row.phase) * Math.max(2.5, row.mag * 8)}
                        y2={10 - Math.sin(row.phase) * Math.max(2.5, row.mag * 8)}
                        stroke={`hsl(${hueOfPhase(row.phase)} 88% 66%)`}
                        strokeWidth={1.4}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>{(row.phase * 180 / Math.PI).toFixed(0)}°</span>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {step.re.length > 16 && <div className="card-hint" style={{ marginTop: 7 }}>仅显示前 16 个基态（共 {step.re.length} 个）</div>}
    </div>
  );
}
