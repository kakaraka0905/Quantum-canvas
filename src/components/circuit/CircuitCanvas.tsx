import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { findGateGroup, type Cell } from '../../core/circuit';
import { basisLabel, hueOfPhase } from '../../core/observables';
import { perQubitStates, type SimulationResult } from '../../core/simulator';
import { dragItem, parseDragPayload, type DragItem } from '../../hooks/useDragGate';
import { useCircuitStore, type GridPos } from '../../store/useCircuitStore';
import { useUIStore } from '../../store/useUIStore';
import { Button } from '../ui';
import { GateChip } from './GateChip';
import { DisplayChip } from './DisplayChip';

function isValidDrop(item: ReturnType<typeof dragItem.get>, col: number, wire: number, qubitCount: number, circuit: ReturnType<typeof useCircuitStore.getState>['circuit']): boolean {
  if (!item) return false;
  if (item.type === 'display') return wire >= 0 && wire < qubitCount;
  if (item.type === 'gate') {
    const need = item.op === 'CCX' ? 3 : ['CNOT', 'CZ', 'SWAP'].includes(item.op) ? 2 : 1;
    return qubitCount >= need && col >= 0 && wire >= 0 && wire < qubitCount;
  }
  const source = circuit.cols[item.from.col]?.[item.from.wire];
  if (!source) return false;
  const entries = source.kind === 'gate' ? findGateGroup(circuit, item.from.col, item.from.wire) : [{ wire: item.from.wire, cell: source }];
  const dWire = wire - item.from.wire;
  return entries.every((entry) => entry.wire + dWire >= 0 && entry.wire + dWire < qubitCount);
}

export function CircuitCanvas({ simulation, readOnly }: { simulation: SimulationResult; readOnly: boolean }) {
  const circuit = useCircuitStore((state) => state.circuit);
  const selected = useCircuitStore((state) => state.selected);
  const stepCursor = useCircuitStore((state) => state.stepCursor);
  const select = useCircuitStore((state) => state.select);
  const placeGate = useCircuitStore((state) => state.placeGate);
  const placeDisplay = useCircuitStore((state) => state.placeDisplay);
  const moveAt = useCircuitStore((state) => state.moveAt);
  const removeAt = useCircuitStore((state) => state.removeAt);
  const setCircuit = useCircuitStore((state) => state.setCircuit);
  const setInitialState = useCircuitStore((state) => state.setInitialState);
  const notify = useUIStore((state) => state.notify);
  const setExampleLibraryOpen = useUIStore((state) => state.setExampleLibraryOpen);
  const setActiveTab = useUIStore((state) => state.setActiveTab);
  const [hover, setHover] = useState<{ col: number; wire: number; valid: boolean } | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number; label: string } | null>(null);

  const cols = Math.max(circuit.cols.length + 1, 6);
  const rows = Array.from({ length: circuit.qubitCount }, (_, i) => i);
  const colIndices = Array.from({ length: cols }, (_, i) => i);
  const currentStep = simulation.steps[Math.min(stepCursor, simulation.steps.length - 1)];
  const perQubit = useMemo(() => perQubitStates(currentStep, circuit.qubitCount), [currentStep, circuit.qubitCount]);
  const initBits = circuit.initialState ?? '0'.repeat(circuit.qubitCount);

  const toggleInitBit = (wire: number) => {
    if (readOnly) return;
    const chars = initBits.split('');
    chars[wire] = chars[wire] === '1' ? '0' : '1';
    setInitialState(chars.join(''));
  };

  const applyDrop = useCallback((col: number, wire: number, item: DragItem) => {
    dragItem.markDrop(col, wire);
    let ok = false;
    let message = '';
    if (item.type === 'move') {
      ok = moveAt(item.from, { col, wire });
      message = ok ? '门已移动' : '该位置不能放置这一组门';
    } else if (item.type === 'gate') {
      ok = placeGate(col, wire, item.op);
      message = ok ? `已放置 ${item.op}` : '这里放不下这个门，请检查比特数';
    } else {
      ok = placeDisplay(col, wire, item.kind);
      message = ok ? `已插入 ${item.kind} 显示` : '显示工具放置失败';
    }
    if (!ok) notify(message, 'error');
    else select({ col, wire });
  }, [moveAt, placeGate, placeDisplay, notify, select]);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const item = dragItem.pointer();
      if (item) {
        const label = item.type === 'gate' ? item.op : item.type === 'display' ? item.kind : '移动';
        setGhost({ x: event.clientX, y: event.clientY, label });
      }
    };
    const onPointerUp = (event: PointerEvent) => {
      const item = dragItem.endPointer();
      if (!item) return;
      setGhost(null);
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-cell]') as HTMLElement | null;
      if (!target?.dataset.cell) return;
      const [col, wire] = target.dataset.cell.split('-').map(Number);
      applyDrop(col, wire, item);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [applyDrop]);

  const handleDrop = (col: number, wire: number, event: React.DragEvent) => {
    event.preventDefault();
    setHover(null);
    if (dragItem.isRecentDrop(col, wire)) return;
    const raw = event.dataTransfer.getData('application/x-quantum-canvas') || event.dataTransfer.getData('text/plain');
    const item = parseDragPayload(raw) ?? dragItem.get();
    dragItem.clear();
    if (item) applyDrop(col, wire, item);
  };

  const focusCell = (col: number, wire: number) => {
    const element = document.querySelector<HTMLElement>(`[data-cell="${col}-${wire}"]`);
    element?.focus();
  };

  const onCellKeyDown = (event: React.KeyboardEvent, col: number, wire: number) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); focusCell(col + 1, wire); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); focusCell(Math.max(0, col - 1), wire); }
    if (event.key === 'ArrowDown') { event.preventDefault(); focusCell(col, Math.min(circuit.qubitCount - 1, wire + 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); focusCell(col, Math.max(0, wire - 1)); }
    if (event.key === 'Enter') { event.preventDefault(); select({ col, wire }); }
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); removeAt(col, wire); }
  };

  const links: { key: string; left: number; top: number; height: number }[] = [];
  circuit.cols.forEach((col, colIndex) => {
    const seen = new Set<string>();
    col.forEach((cell, wire) => {
      if (!cell || cell.kind !== 'gate' || seen.has(cell.gateId)) return;
      seen.add(cell.gateId);
      const group = findGateGroup(circuit, colIndex, wire);
      if (group.length < 2) return;
      const wires = group.map((entry) => entry.wire);
      const min = Math.min(...wires), max = Math.max(...wires);
      links.push({
        key: `${colIndex}-${cell.gateId}`,
        left: 74 + colIndex * 56 + 28,
        top: 8 + 32 + min * 64,
        height: (max - min) * 64,
      });
    });
  });

  return (
    <div className="canvas-scroll">
      {circuit.cols.length === 0 && (
        <div className="empty-state">
          <div className="orb"><Sparkles size={26} /></div>
          <strong>画布是空的</strong>
          <span>从左侧拖一个 H 门到 q0，或从示例库载入 Bell 线路。</span>
          <Button variant="primary" size="sm" onClick={() => setExampleLibraryOpen(true)}>载入 Bell 示例</Button>
        </div>
      )}
      <div className="circuit-grid" style={{ '--cols': cols } as React.CSSProperties}>
        <span className="cursor-line" data-step-cursor={stepCursor} style={{ left: 74 + stepCursor * 56 }} aria-hidden="true" />
        {links.map((link) => (
          <span key={link.key} className="control-link" style={{ left: link.left, top: link.top, height: link.height }} />
        ))}
        {rows.map((wire) => {
          const bit = initBits[wire] ?? '0';
          const qState = perQubit[wire];
          const hue = hueOfPhase(qState.phase);
          const entangled = qState.bloch.r < 0.95;
          const r = 10;
          const circ = 2 * Math.PI * r;
          const tipX = 13 + Math.cos(qState.phase) * r * 0.72;
          const tipY = 13 - Math.sin(qState.phase) * r * 0.72;
          return (
          <div className="circuit-row" key={wire}>
            <span className="wire-line" />
            <button
              type="button"
              className={`wire-label ${bit === '1' ? 'is-one' : ''}`}
              disabled={readOnly}
              onClick={() => toggleInitBit(wire)}
              title={`点击切换 q${wire} 初态 |0⟩ / |1⟩`}
              aria-label={`切换 q${wire} 初态，当前 |${bit}⟩`}
            >
              <span className="index">q{wire}</span>
              <span className="ket">|{bit}⟩</span>
            </button>
            {colIndices.map((col) => {
              const cell: Cell | null = circuit.cols[col]?.[wire] ?? null;
              const isHover = hover?.col === col && hover?.wire === wire;
              const pos: GridPos = { col, wire };
              const step = simulation.steps[Math.min(col + 1, simulation.steps.length - 1)];
              return (
                <span
                  key={col}
                  className={`drop-cell ${stepCursor > 0 && col === stepCursor - 1 ? 'cursor-col' : ''} ${col < stepCursor - 1 ? 'executed-col' : ''} ${selected?.col === col && selected.wire === wire ? 'focused' : ''} ${isHover ? (hover.valid ? 'drop-valid' : 'drop-invalid') : ''}`}
                  data-cell={`${col}-${wire}`}
                  tabIndex={0}
                  role="gridcell"
                  aria-label={`第 ${col + 1} 列 q${wire}${cell ? `，已有 ${cell.kind === 'gate' ? cell.op : cell.displayKind}` : '，空'}`}
                  onClick={() => select(pos)}
                  onKeyDown={(event) => onCellKeyDown(event, col, wire)}
                  onContextMenu={(event) => { event.preventDefault(); removeAt(col, wire); }}
                  onDragEnter={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    const valid = isValidDrop(dragItem.get(), col, wire, circuit.qubitCount, circuit);
                    setHover((current) => (current?.col === col && current.wire === wire && current.valid === valid
                      ? current
                      : { col, wire, valid }));
                  }}
                  onDragLeave={() => setHover(null)}
                  onDrop={(event) => handleDrop(col, wire, event)}
                >
                  {cell?.kind === 'gate' && (
                    <GateChip
                      cell={cell}
                      pos={pos}
                      selected={selected?.col === col && selected.wire === wire}
                      readOnly={readOnly}
                      onSelect={() => select(pos)}
                      onRemove={() => removeAt(col, wire)}
                    />
                  )}
                  {cell?.kind === 'display' && (
                    <DisplayChip
                      cell={cell}
                      pos={pos}
                      step={step}
                      qubitCount={circuit.qubitCount}
                      readOnly={readOnly}
                      onSelect={() => select(pos)}
                      onRemove={() => removeAt(col, wire)}
                    />
                  )}
                </span>
              );
            })}
            <button
              type="button"
              className="wire-output"
              onClick={() => setActiveTab('state')}
              title={`q${wire} 当前输出 · P(1)=${(qState.prob1 * 100).toFixed(1)}% · 相位 ${(qState.phase * 180 / Math.PI).toFixed(0)}°${entangled ? ' · 已纠缠' : ''} · 点击查看态面板`}
              aria-label={`q${wire} 输出 P(1)=${(qState.prob1 * 100).toFixed(0)}%`}
            >
              <svg width={26} height={26} viewBox="0 0 26 26" aria-hidden="true" style={{ flex: 'none' }}>
                <circle
                  cx={13} cy={13} r={r}
                  fill="var(--panel-3)"
                  stroke={entangled ? 'var(--warning)' : 'var(--border)'}
                  strokeDasharray={entangled ? '2.5 2' : undefined}
                  strokeWidth={1.2}
                />
                <circle
                  cx={13} cy={13} r={r} fill="none"
                  stroke={`hsl(${hue} 80% 60%)`}
                  strokeWidth={3} strokeLinecap="round"
                  strokeDasharray={`${Math.max(0, Math.min(1, qState.prob1)) * circ} ${circ}`}
                  transform="rotate(-90 13 13)"
                  opacity={entangled ? 0.5 : 0.9}
                />
                <line
                  x1={13} y1={13} x2={tipX} y2={tipY}
                  stroke={`hsl(${hue} 88% 66%)`}
                  strokeWidth={1.8} strokeLinecap="round"
                  opacity={entangled ? 0.55 : 1}
                />
                <circle cx={13} cy={13} r={1.8} fill="var(--text)" />
              </svg>
              <span className="wire-output-stats">
                <span className="mono">{(qState.prob1 * 100).toFixed(0)}%</span>
                <span className="wire-mini-bar">
                  <span style={{ width: `${Math.max(0, Math.min(1, qState.prob1)) * 100}%`, background: entangled ? 'var(--warning)' : `hsl(${hue} 78% 58%)` }} />
                </span>
              </span>
            </button>
          </div>
          );
        })}
      </div>
      {circuit.qubitCount === 1 && (
        <div className="muted" style={{ marginTop: 14, fontSize: 11 }}>
          当前只有 1 个比特；受控门需要至少 2 个比特。可在顶栏增加比特数。
        </div>
      )}
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ marginTop: 14, opacity: 0.5 }}
        onClick={() => setCircuit({ ...circuit, cols: [...circuit.cols, Array<Cell | null>(circuit.qubitCount).fill(null)] })}
      >
        + 追加一列（也可直接拖到末尾空格）
      </button>
      <div className="subtle" style={{ marginTop: 10, fontSize: 10 }}>
        计算基：{Array.from({ length: Math.min(8, 2 ** circuit.qubitCount) }, (_, i) => basisLabel(i, circuit.qubitCount)).join(' ')}
        {circuit.qubitCount > 3 ? ' …' : ''}
      </div>
      {ghost && (
        <div
          style={{
            position: 'fixed', left: ghost.x + 12, top: ghost.y + 12, zIndex: 300, pointerEvents: 'none',
            padding: '4px 10px', borderRadius: 8, border: '1px solid var(--primary-line)',
            background: 'var(--panel-2)', color: 'var(--primary)', fontWeight: 700, boxShadow: 'var(--shadow-md)',
          }}
        >
          {ghost.label}
        </div>
      )}
    </div>
  );
}
