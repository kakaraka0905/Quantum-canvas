import { BookOpen } from 'lucide-react';
import type { GateCell } from '../../core/circuit';
import { EXAMPLES, exampleGroups, type Example } from '../../examples';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore } from '../../store/useUIStore';
import { Dialog } from '../ui';

function thumbnail(example: Example): string {
  const ops = example.circuit.cols
    .map((col) => col.find((cell): cell is GateCell => cell?.kind === 'gate')?.op ?? 'D')
    .slice(0, 8);
  return ops.join(' → ') || '空线路';
}

export function ExampleLibrary() {
  const open = useUIStore((state) => state.exampleLibraryOpen);
  const setOpen = useUIStore((state) => state.setExampleLibraryOpen);
  const notify = useUIStore((state) => state.notify);
  const setCurrentExampleId = useUIStore((state) => state.setCurrentExampleId);
  const setCircuit = useCircuitStore((state) => state.setCircuit);
  const setCursor = useCircuitStore((state) => state.setCursor);

  const load = (example: Example) => {
    setCircuit(example.circuit);
    setCursor(example.circuit.cols.length);
    setCurrentExampleId(example.id);
    setOpen(false);
    notify(`已载入「${example.title}」，当前线路已自动保存为历史，可撤销恢复`, 'success');
  };

  return (
    <Dialog open={open} title="示例课程库" onClose={() => setOpen(false)}>
      <div className="example-groups">
        {exampleGroups().map((group) => (
          <div key={group}>
            <div className="example-group-title">{group} · {EXAMPLES.filter((e) => e.group === group).length} 个示例</div>
            <div className="example-cards">
              {EXAMPLES.filter((example) => example.group === group).map((example) => (
                <button key={example.id} type="button" className="example-card" onClick={() => load(example)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <h4>{example.title}</h4>
                    <span className="badge">{example.difficulty}</span>
                  </div>
                  <p>{example.description}</p>
                  <div className="mono subtle" style={{ fontSize: 9, marginBottom: 7 }}>{thumbnail(example)}</div>
                  <span className="btn btn-primary btn-sm"><BookOpen size={12} /> 载入讲解</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Dialog>
  );
}
