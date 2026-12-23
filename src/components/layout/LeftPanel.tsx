import { MousePointer2 } from 'lucide-react';
import { GatePalette } from '../panels/GatePalette';
import { ParamEditor } from '../panels/ParamEditor';

const env = import.meta.env as Record<string, string | undefined>;
const APP_TITLE = env.VITE_APP_TITLE || 'Quantum Canvas';

export function LeftPanel({ readOnly }: { readOnly: boolean }) {
  return (
    <aside className="left-panel" aria-label="门面板">
      <div className="panel-section" style={{ marginBottom: 16 }}>
        <h3 className="panel-title" style={{ marginBottom: 6 }}>{APP_TITLE}</h3>
        <div className="subtle" style={{ fontSize: 11 }}>
          拖门到画布，或先点格子再点门。受控门自动成组。
        </div>
      </div>
      {readOnly && (
        <div className="card" style={{ marginBottom: 16, color: 'var(--warning)', fontSize: 11 }}>
          窄屏演示模式：可回放与查看结果，编辑请在更宽的窗口进行。
        </div>
      )}
      <GatePalette readOnly={readOnly} />
      <ParamEditor />
      <div className="panel-section subtle" style={{ fontSize: 10, lineHeight: 1.8 }}>
        <MousePointer2 size={12} style={{ verticalAlign: -2 }} /> 快捷键
        <div>← / → 单步 · Space 播放</div>
        <div>Delete 删除门 · 右键删组</div>
        <div>Cmd/Ctrl+Z 撤销 · Shift+Z 重做</div>
        <div>方向键移动焦点 · Enter 选中</div>
      </div>
    </aside>
  );
}
