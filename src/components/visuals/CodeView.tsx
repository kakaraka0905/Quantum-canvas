import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import Prism from 'prismjs';
import 'prismjs/components/prism-python';
import { toOpenQASM3, toQiskitPython } from '../../core/qasm';
import type { Circuit } from '../../core/circuit';
import { useUIStore, type CodeTab } from '../../store/useUIStore';
import { IconButton, Segmented } from '../ui';

Prism.languages.qasm = {
  comment: /\/\/.*/,
  string: /"(?:[^"\\]|\\.)*"/,
  keyword: /\b(?:OPENQASM|include|qubit|bit|measure|const|for|if|else)\b/,
  number: /\b\d+(?:\.\d+)?\b/,
  function: /\b(?:h|x|y|z|s|sdg|t|tdg|rx|ry|rz|p|cx|cz|swap|ccx|id)\b/,
};

export function CodeView({ circuit, onCopy }: { circuit: Circuit; onCopy?: () => void }) {
  const codeTab = useUIStore((state) => state.codeTab);
  const setCodeTab = useUIStore((state) => state.setCodeTab);
  const notify = useUIStore((state) => state.notify);
  const [copied, setCopied] = useState(false);
  const code = useMemo(() => (codeTab === 'qasm' ? toOpenQASM3(circuit) : toQiskitPython(circuit)), [circuit, codeTab]);
  const html = useMemo(
    () => Prism.highlight(code, codeTab === 'qasm' ? Prism.languages.qasm : Prism.languages.python, codeTab),
    [code, codeTab],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      onCopy?.();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
      notify('代码已复制到剪贴板', 'success');
    } catch {
      notify('复制失败，请手动选择文本', 'error');
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">电路代码（只读）</span>
        <IconButton label="复制代码" title="复制代码" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />}</IconButton>
      </div>
      <div className="code-tabs">
        <Segmented
          label="代码语言"
          value={codeTab}
          options={[{ value: 'qasm' as CodeTab, label: 'OpenQASM 3' }, { value: 'qiskit' as CodeTab, label: 'Qiskit Python' }]}
          onChange={setCodeTab}
        />
      </div>
      <pre className="code-block"><code dangerouslySetInnerHTML={{ __html: html }} /></pre>
      <div className="card-hint" style={{ marginTop: 7 }}>显示工具会被忽略并生成注释；角度以 pi 分数显示。</div>
    </div>
  );
}
