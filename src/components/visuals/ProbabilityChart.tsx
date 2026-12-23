import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Dices, RotateCcw } from 'lucide-react';
import { basisLabel } from '../../core/observables';
import { measureOnce, sampleCounts, type CollapseOutcome } from '../../core/sampling';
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

  const [collapse, setCollapse] = useState<CollapseOutcome | null>(null);
  const [collapseHistory, setCollapseHistory] = useState<Record<string, number>>({});

  useEffect(() => {
    setCollapse(null);
    setCollapseHistory({});
  }, [step]);

  const counts = useMemo(
    () => (showCounts ? sampleCounts(step.probabilities, shots, seed, qubitCount) : null),
    [showCounts, step, shots, seed, qubitCount],
  );

  const runCollapse = () => {
    const outcome = measureOnce(step.probabilities, qubitCount);
    setCollapse(outcome);
    setCollapseHistory((prev) => ({
      ...prev,
      [outcome.label]: (prev[outcome.label] ?? 0) + 1,
    }));
  };

  const resetCollapse = () => {
    setCollapse(null);
    setCollapseHistory({});
  };

  const historyEntries = Object.entries(collapseHistory).sort((a, b) => b[1] - a[1]);
  const totalCollapses = historyEntries.reduce((sum, [, count]) => sum + count, 0);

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
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <button type="button" className={`btn btn-sm ${collapse ? 'btn-primary' : ''}`} onClick={runCollapse} title="按当前理论概率做一次随机测量坍缩体验">
            <Dices size={12} /> 测一次
          </button>
          <button type="button" className={`btn btn-sm ${showCounts ? 'btn-primary' : ''}`} onClick={() => setShowCounts(!showCounts)}>
            {showCounts ? '对照采样' : '显示采样'}
          </button>
        </span>
      </div>
      <div className="card-hint" style={{ marginBottom: 8 }}>
        第 {stepCursor} 步 · 理论概率来自理想态向量{showCounts ? '，灰条为有限次测量频率' : ''}
      </div>
      {collapse && (
        <div className="collapse-banner" data-collapse-result>
          <div className="collapse-top">
            <div>
              <div className="subtle" style={{ fontSize: 10 }}>单次测量已坍缩至</div>
              <div className="collapse-ket">{collapse.label}</div>
            </div>
            <div className="collapse-meta">
              <div className="collapse-bits mono">
                {collapse.bits.split('').map((bit, wire) => (
                  <span key={wire}>q{wire}={bit}</span>
                ))}
              </div>
              <div className="subtle" style={{ fontSize: 10 }}>理论概率 {(collapse.probability * 100).toFixed(1)}%</div>
            </div>
          </div>
          {totalCollapses > 0 && (
            <div className="mono subtle" style={{ fontSize: 10.5, marginTop: 6 }}>
              已测 {totalCollapses} 次：{historyEntries.slice(0, 6).map(([label, n]) => `${label}×${n}`).join(' · ')}
            </div>
          )}
          <div className="card-hint" style={{ marginTop: 5 }}>
            单次测量使叠加态随机坍缩到单一基态；再测一次或恢复叠加观察统计规律。
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={runCollapse}>
              <Dices size={12} /> 再测一次
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetCollapse}>
              <RotateCcw size={12} /> 恢复叠加
            </button>
          </div>
        </div>
      )}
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
        <div key={index} className={`prob-row ${collapse?.index === index ? 'collapsed-hit' : ''}`}>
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
