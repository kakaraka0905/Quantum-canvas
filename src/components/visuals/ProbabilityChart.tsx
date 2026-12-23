import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import { basisLabel } from '../../core/observables';
import { sampleCounts } from '../../core/sampling';
import type { SimulationResult } from '../../core/simulator';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore } from '../../store/useUIStore';
import { Slider } from '../ui';

export function ProbabilityChart({ simulation }: { simulation: SimulationResult }) {
  const stepCursor = useCircuitStore((state) => state.stepCursor);
  const qubitCount = useCircuitStore((state) => state.circuit.qubitCount);
  const shots = useCircuitStore((state) => state.shots);
  const seed = useCircuitStore((state) => state.seed);
  const setShots = useCircuitStore((state) => state.setShots);
  const setSeed = useCircuitStore((state) => state.setSeed);
  const showCounts = useUIStore((state) => state.showCounts);
  const setShowCounts = useUIStore((state) => state.setShowCounts);
  const step = simulation.steps[Math.min(stepCursor, simulation.steps.length - 1)];

  const counts = useMemo(
    () => (showCounts ? sampleCounts(step.probabilities, shots, seed, qubitCount) : null),
    [showCounts, step, shots, seed, qubitCount],
  );

  const entries = step.probabilities
    .map((p, index) => ({ p, index, shots: (counts?.[basisLabel(index, qubitCount)] ?? 0) / shots }))
    .sort((a, b) => b.p - a.p);
  const collapsed = entries.length > 16;
  const visible = collapsed ? entries.slice(0, 8) : entries;
  const other = collapsed ? entries.slice(8).reduce((sum, item) => sum + item.p, 0) : 0;

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title"><BarChart3 size={13} style={{ verticalAlign: -2, marginRight: 5 }} />计算基概率</span>
        <button type="button" className={`btn btn-sm ${showCounts ? 'btn-primary' : ''}`} onClick={() => setShowCounts(!showCounts)}>
          {showCounts ? '对照采样' : '显示采样'}
        </button>
      </div>
      <div className="card-hint" style={{ marginBottom: 8 }}>
        第 {stepCursor} 步 · 理论概率来自理想态向量{showCounts ? '，灰条为有限次测量频率' : ''}
      </div>
      {showCounts && (
        <>
          <div className="legend">
            <span><i style={{ background: 'var(--bar-from)' }} />理论</span>
            <span><i style={{ background: 'var(--text-3)' }} />采样 {shots} shots</span>
          </div>
          <div className="param-row">
            <Slider label="采样次数" value={shots} min={16} max={8192} step={16} onChange={setShots} />
            <span className="param-value">{shots}</span>
          </div>
          <div className="param-row">
            <span className="subtle">随机种子</span>
            <input className="number-input" type="number" value={seed} onChange={(event) => setSeed(Number(event.target.value))} aria-label="随机种子" />
          </div>
          <div className="card-hint" style={{ margin: '6px 0 10px' }}>
            固定 seed 可复现；shots 越大，灰条越接近理论值。采样不坍缩态。
          </div>
        </>
      )}
      {visible.map(({ p, index, shots: freq }) => (
        <div key={index} className="prob-row">
          <span className="prob-label">{basisLabel(index, qubitCount)}</span>
          <span className="prob-bar-bg">
            {showCounts && <span className="prob-bar shots" style={{ width: `${Math.max(0, freq) * 100}%` }} />}
            <span className="prob-bar" style={{ width: `${Math.max(0, p) * 100}%`, opacity: 0.85 }} />
          </span>
          <span className="prob-value">{(p * 100).toFixed(1)}%</span>
        </div>
      ))}
      {collapsed && (
        <div className="prob-row">
          <span className="prob-label">其他</span>
          <span className="prob-bar-bg"><span className="prob-bar" style={{ width: `${other * 100}%` }} /></span>
          <span className="prob-value">{(other * 100).toFixed(1)}%</span>
        </div>
      )}
      {simulation.diagnostics.warnings.map((warning) => (
        <div key={warning} className="muted" style={{ color: 'var(--danger)', marginTop: 8, fontSize: 11 }}>{warning}</div>
      ))}
    </div>
  );
}
