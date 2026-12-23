import { ChevronLeft, ChevronRight, ChevronsRight, Pause, Play, RotateCcw } from 'lucide-react';
import type { usePlayback } from '../../hooks/usePlayback';
import { useCircuitStore } from '../../store/useCircuitStore';
import { IconButton, Segmented } from '../ui';

export function Timeline({ playback }: { playback: ReturnType<typeof usePlayback> }) {
  const setCursor = useCircuitStore((state) => state.setCursor);
  const cols = useCircuitStore((state) => state.circuit.cols.length);
  const segments = Array.from({ length: cols + 1 }, (_, i) => i);

  return (
    <div className="timeline">
      <div className="timeline-top">
        <IconButton label="回到初态" title="回到初态" onClick={playback.reset}><RotateCcw size={15} /></IconButton>
        <IconButton label="上一步" title="上一步 (←)" onClick={playback.back} disabled={playback.stepCursor === 0}><ChevronLeft size={17} /></IconButton>
        <IconButton label={playback.playing ? '暂停' : '播放'} title="播放 / 暂停 (Space)" onClick={playback.toggle} active={playback.playing}>
          {playback.playing ? <Pause size={16} /> : <Play size={16} />}
        </IconButton>
        <IconButton label="下一步" title="下一步 (→)" onClick={playback.step} disabled={playback.stepCursor >= cols}><ChevronRight size={17} /></IconButton>
        <IconButton label="跳到末态" title="跳到末态" onClick={() => setCursor(cols)} disabled={playback.stepCursor >= cols}><ChevronsRight size={17} /></IconButton>
        <Segmented
          label="播放速度"
          value={String(playback.speed) as '1' | '2' | '4'}
          options={[{ value: '1', label: '1×' }, { value: '2', label: '2×' }, { value: '4', label: '4×' }]}
          onChange={(value) => playback.setSpeed(Number(value))}
        />
        <div className="topbar-spacer" />
        <span className="step-badge">
          步骤 {playback.stepCursor} / {cols} · {playback.stepCursor === 0 ? '初态' : `执行完第 ${playback.stepCursor} 列`}
        </span>
      </div>
      <div className="timeline-track" role="slider" aria-label="回放游标" aria-valuemin={0} aria-valuemax={cols} aria-valuenow={playback.stepCursor} tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') setCursor(playback.stepCursor + 1);
          if (event.key === 'ArrowLeft') setCursor(playback.stepCursor - 1);
        }}>
        {segments.map((segment) => (
          <button
            key={segment}
            type="button"
            className={`timeline-seg ${segment < playback.stepCursor ? 'done' : ''} ${segment === playback.stepCursor ? 'current' : ''}`}
            onClick={() => setCursor(segment)}
            title={`第 ${segment} 步`}
            aria-label={`跳到第 ${segment} 步`}
          />
        ))}
      </div>
    </div>
  );
}
