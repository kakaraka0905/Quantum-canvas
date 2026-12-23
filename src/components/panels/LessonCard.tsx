import { Lightbulb } from 'lucide-react';
import { findExample, type WatchKind } from '../../examples';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore, type ResultTab } from '../../store/useUIStore';

const WATCH_LABELS: Record<WatchKind, string> = {
  probability: '概率', bloch: '布洛赫球', phase: '相位盘', amplitude: '振幅', counts: '采样',
};

const TAB_BY_WATCH: Record<WatchKind, ResultTab> = {
  probability: 'results', counts: 'results', amplitude: 'results', bloch: 'state', phase: 'state',
};

export function LessonCard() {
  const stepCursor = useCircuitStore((state) => state.stepCursor);
  const currentExampleId = useUIStore((state) => state.currentExampleId);
  const setActiveTab = useUIStore((state) => state.setActiveTab);
  const setShowCounts = useUIStore((state) => state.setShowCounts);
  const example = currentExampleId ? findExample(currentExampleId) : undefined;

  if (!example) {
    return (
      <div className="lesson-card">
        <div className="lesson-eyebrow">讲解卡</div>
        <div className="lesson-title">自由编辑模式</div>
        <div className="lesson-text">当前线路不是示例。可从示例库载入课程，讲解卡会随回放步骤自动切换。</div>
      </div>
    );
  }

  const steps = example.lesson;
  let index = 0;
  steps.forEach((step, i) => { if (step.atColumn <= stepCursor) index = i; });
  const step = steps[index];

  return (
    <div className="lesson-card">
      <div className="lesson-eyebrow"><Lightbulb size={11} style={{ verticalAlign: -1 }} /> {example.group} · {example.title}</div>
      <div className="lesson-title">{step.title}</div>
      <div className="lesson-text">{step.text}</div>
      <div className="watch-list">
        {step.watch.map((watch) => (
          <button
            key={watch}
            type="button"
            className="watch-tag active"
            onClick={() => {
              setActiveTab(TAB_BY_WATCH[watch]);
              if (watch === 'counts') setShowCounts(true);
            }}
          >
            {WATCH_LABELS[watch]}
          </button>
        ))}
      </div>
      <div className="subtle" style={{ fontSize: 10, marginTop: 8 }}>
        讲解 {index + 1}/{steps.length} · 随步骤 {stepCursor} 自动切换 · 理想模拟、无噪声
      </div>
    </div>
  );
}
