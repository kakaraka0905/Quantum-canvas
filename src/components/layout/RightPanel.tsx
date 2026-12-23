import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { blochVector } from '../../core/observables';
import { perQubitStates, type SimulationResult } from '../../core/simulator';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore, type ResultTab } from '../../store/useUIStore';
import { LessonCard } from '../panels/LessonCard';
import { AmplitudeTable } from '../visuals/AmplitudeTable';
import { BlochSphere } from '../visuals/BlochSphere';
import { CodeView } from '../visuals/CodeView';
import { PhaseDisc } from '../visuals/PhaseDisc';
import { ProbabilityChart } from '../visuals/ProbabilityChart';
import { ErrorBoundary, IconButton, Segmented } from '../ui';

const TABS: { value: ResultTab; label: string }[] = [
  { value: 'results', label: '结果' },
  { value: 'state', label: '态' },
  { value: 'lesson', label: '讲解' },
  { value: 'code', label: '代码' },
];

export function RightPanel({ simulation }: { simulation: SimulationResult }) {
  const activeTab = useUIStore((state) => state.activeTab);
  const setActiveTab = useUIStore((state) => state.setActiveTab);
  const drawerOpen = useUIStore((state) => state.drawerOpen);
  const setDrawerOpen = useUIStore((state) => state.setDrawerOpen);
  const stepCursor = useCircuitStore((state) => state.stepCursor);
  const circuit = useCircuitStore((state) => state.circuit);
  const [blochQubit, setBlochQubit] = useState(0);
  const clampedCursor = Math.min(stepCursor, simulation.steps.length - 1);
  const step = simulation.steps[clampedCursor];
  const perQubit = useMemo(() => perQubitStates(step, circuit.qubitCount), [step, circuit.qubitCount]);
  const qubit = Math.min(blochQubit, circuit.qubitCount - 1);
  const info = perQubit[qubit];
  const trajectory = useMemo(
    () => simulation.steps.slice(0, clampedCursor + 1).map((s) => blochVector(s.re, s.im, circuit.qubitCount, qubit)),
    [simulation.steps, clampedCursor, circuit.qubitCount, qubit],
  );

  return (
    <aside className={`right-panel ${drawerOpen ? 'open' : ''}`} aria-label="结果与讲解面板">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Segmented label="结果面板" value={activeTab} options={TABS} onChange={setActiveTab} />
        <IconButton label="关闭结果抽屉" className="drawer-toggle" onClick={() => setDrawerOpen(false)}><X size={15} /></IconButton>
      </div>
      <LessonCard />
      <ErrorBoundary label="概率图">
        {activeTab === 'results' && <ProbabilityChart simulation={simulation} />}
      </ErrorBoundary>
      {activeTab === 'results' && (
        <ErrorBoundary label="振幅表"><AmplitudeTable simulation={simulation} /></ErrorBoundary>
      )}
      {activeTab === 'state' && (
        <>
          <ErrorBoundary label="相位盘">
            <div className="card">
              <div className="card-header"><span className="card-title">相位盘</span><span className="card-hint">填充 = P(1)，指针 = 相位</span></div>
              <div className="qubit-grid">
                {perQubit.map((q) => (
                  <PhaseDisc key={q.wire} qubit={q.wire} prob1={q.prob1} phase={q.phase} />
                ))}
              </div>
            </div>
          </ErrorBoundary>
          <ErrorBoundary label="布洛赫球">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Segmented
                label="选择比特"
                value={String(qubit)}
                options={perQubit.map((q) => ({ value: String(q.wire), label: `q${q.wire}` }))}
                onChange={(value) => setBlochQubit(Number(value))}
              />
            </div>
            <BlochSphere qubit={qubit} bloch={info.bloch} trajectory={trajectory} />
          </ErrorBoundary>
          <div className="card-hint">第 {stepCursor} 步 · 混态的约化布洛赫向量会缩短，这是纠缠的信号。</div>
        </>
      )}
      {activeTab === 'lesson' && (
        <div className="card">
          <div className="card-title">45 分钟课程路线</div>
          <ol style={{ paddingLeft: 18, margin: '10px 0 0', color: 'var(--text-2)', lineHeight: 1.9, fontSize: 11 }}>
            <li>单比特叠加（H）：概率从确定到 50/50（5 分钟）</li>
            <li>相位与干涉（H–P–H）：相位如何变成概率（8 分钟）</li>
            <li>Bell 态：逐列回放，布洛赫向量缩短（10 分钟）</li>
            <li>测量：打开采样对照，改变 shots（7 分钟）</li>
            <li>协议示例：超密编码 / 隐形传态（10 分钟）</li>
            <li>让学生导出 QASM 做课后作业（5 分钟）</li>
          </ol>
          <div className="card-hint" style={{ marginTop: 10 }}>所有结果均为理想模拟、无噪声；采样不坍缩态。</div>
        </div>
      )}
      {activeTab === 'code' && (
        <ErrorBoundary label="代码视图"><CodeView circuit={circuit} /></ErrorBoundary>
      )}
      <div className="subtle" style={{ fontSize: 10, marginTop: 'auto', paddingTop: 12 }}>
        当前步 {stepCursor} · 归一化误差 {simulation.diagnostics.normError.toExponential(1)} · 共 {step.re.length} 个基态
      </div>
    </aside>
  );
}
