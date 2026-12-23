import { ChevronRight, CircleCheck, Trash2, TriangleAlert } from 'lucide-react';
import type { usePlayback } from '../../hooks/usePlayback';
import { validateCircuit } from '../../core/validate';
import type { SimulationResult } from '../../core/simulator';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore } from '../../store/useUIStore';
import { Button } from '../ui';
import { CircuitCanvas } from '../circuit/CircuitCanvas';
import { Timeline } from '../visuals/Timeline';
import { LeftPanel } from './LeftPanel';
import { RightPanel } from './RightPanel';

const GUIDE: { title: string; text: string; style: React.CSSProperties }[] = [
  { title: '① 拖一个门', text: '从左侧把 H 拖到 q0 的第一个格子，直方图会立刻变化。', style: { left: 264, top: 92 } },
  { title: '② 看结果', text: '右栏实时显示概率、振幅与布洛赫球；点击各类门可改变参数。', style: { right: 376, top: 92 } },
  { title: '③ 单步回放', text: '用底部的 → 或 Space 逐列推进，讲解卡会同步切换。', style: { left: '50%', transform: 'translateX(-50%)', bottom: 112 } },
];

export function AppShell({ playback, simulation, readOnly }: {
  playback: ReturnType<typeof usePlayback>;
  simulation: SimulationResult;
  readOnly: boolean;
}) {
  const circuit = useCircuitStore((state) => state.circuit);
  const clear = useCircuitStore((state) => state.clear);
  const issues = validateCircuit(circuit);
  const guideStep = useUIStore((state) => state.guideStep);
  const guideDismissed = useUIStore((state) => state.guideDismissed);
  const setGuideStep = useUIStore((state) => state.setGuideStep);
  const dismissGuide = useUIStore((state) => state.dismissGuide);
  const presentationMode = useUIStore((state) => state.presentationMode);
  const notify = useUIStore((state) => state.notify);

  const guide = GUIDE[guideStep];

  return (
    <div className="workspace">
      {!presentationMode && <LeftPanel readOnly={readOnly} />}
      <main className="center-stage">
        {readOnly && <div className="readonly-banner">演示只读模式 · 可回放与查看结果，编辑请放大窗口</div>}
        <div className="canvas-toolbar">
          <span className="step-badge">线路 · {circuit.cols.length} 列 · {circuit.qubitCount} 比特</span>
          {presentationMode && (
            <span className="badge" style={{ marginLeft: 4 }}>投屏演示中 · ← / → 单步 · Space 播放 · Esc 退出</span>
          )}
          <span className="topbar-spacer" />
          {issues.length === 0 ? (
            <span className="card-hint" style={{ color: 'var(--success)' }}><CircleCheck size={12} style={{ verticalAlign: -2 }} /> 线路合法</span>
          ) : (
            <span className="card-hint" style={{ color: 'var(--danger)' }} title={issues.map((i) => i.message).join('；')}>
              <TriangleAlert size={12} style={{ verticalAlign: -2 }} /> {issues.length} 处问题
            </span>
          )}
          {!presentationMode && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => { clear(); notify('线路已清空，可撤销恢复', 'info'); }}
            >
              <Trash2 size={13} /> 清空
            </Button>
          )}
        </div>
        <CircuitCanvas simulation={simulation} readOnly={readOnly || presentationMode} />
        <Timeline playback={playback} />
      </main>
      <RightPanel simulation={simulation} />
      {!presentationMode && !guideDismissed && guide && (
        <div className="guide-bubble" style={guide.style}>
          <b>{guide.title}</b>
          <span className="muted">{guide.text}</span>
          <div className="guide-actions">
            <Button size="sm" variant="ghost" onClick={dismissGuide}>跳过</Button>
            <Button size="sm" variant="primary" onClick={() => setGuideStep(guideStep + 1)}>下一步 <ChevronRight size={12} /></Button>
          </div>
        </div>
      )}
    </div>
  );
}
