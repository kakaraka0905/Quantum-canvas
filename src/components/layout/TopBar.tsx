import { useRef, useState } from 'react';
import {
  Atom, BookOpen, ChevronDown, Download, FileCode2, FileJson, Keyboard, Minimize2, Minus, Moon,
  PanelRight, Pause, Play, Plus, Presentation, Redo2, Share2, Sun, Undo2, Upload,
} from 'lucide-react';
import { toCircuitJSON } from '../../core/circuit';
import { toOpenQASM3, toQiskitPython } from '../../core/qasm';
import { toShareHash } from '../../core/share';
import { fromCircuitJSON } from '../../core/validate';
import type { usePlayback } from '../../hooks/usePlayback';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore } from '../../store/useUIStore';
import { Dialog, IconButton, Tooltip } from '../ui';

async function copyText(text: string): Promise<boolean> {
  if (typeof window !== 'undefined' && window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* fall back to execCommand */ }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function download(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function safeName(name: string): string {
  return name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_') || 'circuit';
}

const env = import.meta.env as Record<string, string | undefined>;
const APP_TITLE = env.VITE_APP_TITLE || 'Quantum Canvas';
const APP_SUBTITLE = env.VITE_APP_SUBTITLE || '量子演算台';

export function TopBar({ playback }: { playback: ReturnType<typeof usePlayback> }) {
  const circuit = useCircuitStore((state) => state.circuit);
  const stepCursor = useCircuitStore((state) => state.stepCursor);
  const rename = useCircuitStore((state) => state.rename);
  const setQubitCount = useCircuitStore((state) => state.setQubitCount);
  const undo = useCircuitStore((state) => state.undo);
  const redo = useCircuitStore((state) => state.redo);
  const past = useCircuitStore((state) => state.past.length);
  const future = useCircuitStore((state) => state.future.length);
  const setCircuit = useCircuitStore((state) => state.setCircuit);
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);
  const setExampleLibraryOpen = useUIStore((state) => state.setExampleLibraryOpen);
  const exportMenuOpen = useUIStore((state) => state.exportMenuOpen);
  const setExportMenuOpen = useUIStore((state) => state.setExportMenuOpen);
  const setDrawerOpen = useUIStore((state) => state.setDrawerOpen);
  const notify = useUIStore((state) => state.notify);
  const setActiveTab = useUIStore((state) => state.setActiveTab);
  const setCurrentExampleId = useUIStore((state) => state.setCurrentExampleId);
  const presentationMode = useUIStore((state) => state.presentationMode);
  const togglePresentationMode = useUIStore((state) => state.togglePresentationMode);
  const fileInput = useRef<HTMLInputElement>(null);
  const [shareDialog, setShareDialog] = useState<{ label: string; text: string } | null>(null);

  const share = async () => {
    let payload: string;
    let isHash = true;
    try {
      payload = `${window.location.href.split('#')[0]}${toShareHash({ ...circuit, cursor: stepCursor })}`;
    } catch {
      payload = toCircuitJSON(circuit, true);
      isHash = false;
    }
    const copied = await copyText(payload);
    if (copied) {
      notify(isHash ? '分享链接已复制，打开后线路与游标位置一致' : '链接过长，已复制线路 JSON', isHash ? 'success' : 'info');
    } else {
      setShareDialog({
        label: isHash ? '分享链接（当前环境不支持自动复制，请手动复制）' : '线路 JSON（链接过长且不支持自动复制，请手动复制）',
        text: payload,
      });
    }
  };

  const exportFile = (kind: 'json' | 'qasm' | 'python') => {
    const name = safeName(circuit.name);
    if (kind === 'json') download(`${name}.json`, toCircuitJSON(circuit, true), 'application/json');
    if (kind === 'qasm') download(`${name}.qasm`, toOpenQASM3(circuit));
    if (kind === 'python') download(`${name}.py`, toQiskitPython(circuit));
    setExportMenuOpen(false);
    notify(`已导出 ${kind.toUpperCase()} 文件`, 'success');
  };

  const importFile = async (file: File) => {
    try {
      const parsed = fromCircuitJSON(await file.text());
      setCircuit(parsed);
      setCurrentExampleId(null);
      notify('线路导入成功', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : '导入失败', 'error');
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <span className="brand-mark"><Atom size={17} /></span>
        <span>
          <span className="brand-name">{APP_TITLE}</span>
          <span className="brand-sub" style={{ display: 'block', lineHeight: 1 }}>{APP_SUBTITLE}</span>
        </span>
      </div>
      <Tooltip text="示例课程库">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setExampleLibraryOpen(true)}>
          <BookOpen size={14} /><span className="hide-narrow">示例库</span>
        </button>
      </Tooltip>
      <div className="topbar-divider" />
      <input
        className="circuit-name"
        aria-label="线路名称"
        value={circuit.name}
        onChange={(event) => rename(event.target.value)}
        spellCheck={false}
      />
      {!presentationMode && (
        <>
          <div className="topbar-divider hide-narrow" />
          <div className="hide-narrow" style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Tooltip text="减少比特数（会丢弃越界门）">
              <IconButton label="减少比特数" onClick={() => setQubitCount(circuit.qubitCount - 1)} disabled={circuit.qubitCount <= 1}><Minus size={14} /></IconButton>
            </Tooltip>
            <span className="mono" style={{ minWidth: 26, textAlign: 'center', fontSize: 12 }}>{circuit.qubitCount}q</span>
            <Tooltip text="增加比特数">
              <IconButton label="增加比特数" onClick={() => setQubitCount(circuit.qubitCount + 1)} disabled={circuit.qubitCount >= 10}><Plus size={14} /></IconButton>
            </Tooltip>
          </div>
          <div className="topbar-divider hide-narrow" />
          <Tooltip text="撤销 Cmd/Ctrl+Z">
            <IconButton label="撤销" onClick={undo} disabled={past === 0}><Undo2 size={15} /></IconButton>
          </Tooltip>
          <Tooltip text="重做 Cmd/Ctrl+Shift+Z">
            <IconButton label="重做" onClick={redo} disabled={future === 0}><Redo2 size={15} /></IconButton>
          </Tooltip>
        </>
      )}
      <Tooltip text="播放 / 暂停 (Space)">
        <IconButton label={playback.playing ? '暂停' : '播放'} active={playback.playing} onClick={playback.toggle}>
          {playback.playing ? <Pause size={15} /> : <Play size={15} />}
        </IconButton>
      </Tooltip>
      <div className="topbar-spacer" />
      <Tooltip text="教师投屏演示模式（Esc 退出）">
        <button
          type="button"
          className={`btn btn-sm ${presentationMode ? 'btn-primary' : 'btn-ghost'}`}
          aria-pressed={presentationMode}
          onClick={togglePresentationMode}
        >
          {presentationMode ? <Minimize2 size={14} /> : <Presentation size={14} />}
          <span className="hide-narrow">{presentationMode ? '退出投屏' : '投屏模式'}</span>
        </button>
      </Tooltip>
      {!presentationMode && (
        <Tooltip text="键盘快捷键">
          <button type="button" className="btn btn-ghost btn-sm hide-narrow" onClick={() => setActiveTab('lesson')} title="←/→ 单步，Space 播放，Delete 删除门">
            <Keyboard size={14} />
          </button>
        </Tooltip>
      )}
      <Tooltip text={theme === 'dark' ? '切换亮色主题' : '切换深色主题'}>
        <IconButton label="切换主题" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}</IconButton>
      </Tooltip>
      <Tooltip text="复制分享链接">
        <button type="button" className="btn btn-sm" onClick={share}><Share2 size={13} /><span className="hide-narrow">分享</span></button>
      </Tooltip>
      <div style={{ position: 'relative' }}>
        <button type="button" className="btn btn-sm" onClick={(event) => { event.stopPropagation(); setExportMenuOpen(!exportMenuOpen); }} aria-expanded={exportMenuOpen}>
          <Download size={13} /><span className="hide-narrow">导出</span><ChevronDown size={12} />
        </button>
        {exportMenuOpen && (
          <div className="card" style={{ position: 'absolute', right: 0, top: 36, zIndex: 80, width: 190, padding: 6 }}>
            <button type="button" className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => exportFile('json')}><FileJson size={13} /> 线路 JSON</button>
            <button type="button" className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => exportFile('qasm')}><FileCode2 size={13} /> OpenQASM 3</button>
            <button type="button" className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => exportFile('python')}><FileCode2 size={13} /> Qiskit Python</button>
            <button type="button" className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => fileInput.current?.click()}><Upload size={13} /> 导入 JSON</button>
          </div>
        )}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void importFile(file);
          event.target.value = '';
        }}
      />
      <IconButton label="打开结果抽屉" className="drawer-toggle" onClick={() => setDrawerOpen(true)}><PanelRight size={16} /></IconButton>
      <Dialog open={Boolean(shareDialog)} title="分享线路" onClose={() => setShareDialog(null)}>
        {shareDialog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="muted" style={{ fontSize: 12 }}>{shareDialog.label}</div>
            <textarea
              className="number-input"
              aria-label="分享内容"
              readOnly
              rows={4}
              value={shareDialog.text}
              style={{ width: '100%', resize: 'vertical' }}
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>
        )}
      </Dialog>
    </header>
  );
}
