import { beforeEach, describe, expect, it } from 'vitest';
import { emptyCircuit } from '../../core/circuit';
import { simulate } from '../../core/simulator';
import { useCircuitStore } from '../useCircuitStore';

function reset(qubitCount = 2) {
  useCircuitStore.setState({
    circuit: emptyCircuit(qubitCount, '测试'),
    past: [],
    future: [],
    selected: null,
    stepCursor: 0,
  });
}

describe('线路状态管理', () => {
  beforeEach(() => reset());

  it('放置 H + CNOT 后模拟结果立即为 Bell 50/50', () => {
    const store = useCircuitStore.getState();
    expect(store.placeGate(0, 0, 'H')).toBe(true);
    expect(store.placeGate(1, 0, 'CNOT')).toBe(true);
    const result = simulate(useCircuitStore.getState().circuit);
    expect(result.probabilities[0]).toBeCloseTo(0.5, 12);
    expect(result.probabilities[3]).toBeCloseTo(0.5, 12);
  });

  it('受控门成组删除与撤销 / 重做', () => {
    const store = useCircuitStore.getState();
    store.placeGate(0, 0, 'H');
    store.placeGate(1, 0, 'CNOT');
    const withBell = useCircuitStore.getState().circuit;
    expect(useCircuitStore.getState().removeAt(1, 0)).toBe(true);
    expect(useCircuitStore.getState().circuit.cols[1].filter(Boolean)).toHaveLength(0);
    useCircuitStore.getState().undo();
    expect(useCircuitStore.getState().circuit).toEqual(withBell);
    useCircuitStore.getState().redo();
    expect(useCircuitStore.getState().circuit.cols[1].filter(Boolean)).toHaveLength(0);
  });

  it('整组移动受控门', () => {
    const store = useCircuitStore.getState();
    store.placeGate(0, 0, 'CNOT');
    expect(useCircuitStore.getState().moveAt({ col: 0, wire: 0 }, { col: 2, wire: 0 })).toBe(true);
    const col = useCircuitStore.getState().circuit.cols[2];
    expect(col[0]?.kind === 'gate' && col[0].role).toBe('control');
    expect(col[1]?.kind === 'gate' && col[1].role).toBe('target');
  });

  it('缩小比特数时丢弃越界门且线路仍合法', () => {
    reset(3);
    useCircuitStore.getState().placeGate(0, 2, 'H');
    useCircuitStore.getState().placeGate(1, 0, 'H');
    useCircuitStore.getState().setQubitCount(2);
    const circuit = useCircuitStore.getState().circuit;
    expect(circuit.qubitCount).toBe(2);
    expect(circuit.cols[0][1]).toBeNull();
    expect(circuit.cols[1][0]).not.toBeNull();
    expect(() => simulate(circuit)).not.toThrow();
  });

  it('单比特线路拒绝放置 CNOT', () => {
    reset(1);
    expect(useCircuitStore.getState().placeGate(0, 0, 'CNOT')).toBe(false);
  });

  it('参数修改与初态修改触发线路变化', () => {
    useCircuitStore.getState().placeGate(0, 0, 'RX');
    useCircuitStore.getState().setParam(0, 0, Math.PI / 4);
    const cell = useCircuitStore.getState().circuit.cols[0][0];
    expect(cell?.kind === 'gate' && cell.param).toBeCloseTo(Math.PI / 4);
    useCircuitStore.getState().setInitialState('01');
    expect(useCircuitStore.getState().circuit.initialState).toBe('01');
  });

  it('flipMultiGate 翻转 CNOT 和旋转 CCX 目标位', () => {
    const store = useCircuitStore.getState();
    store.placeGate(0, 0, 'CNOT');
    expect(useCircuitStore.getState().flipMultiGate(0, 0)).toBe(true);
    let col = useCircuitStore.getState().circuit.cols[0];
    expect(col[0]?.kind === 'gate' && col[0].role).toBe('target');
    expect(col[1]?.kind === 'gate' && col[1].role).toBe('control');

    reset(3);
    useCircuitStore.getState().placeGate(0, 0, 'CCX');
    expect(useCircuitStore.getState().flipMultiGate(0, 0)).toBe(true);
    col = useCircuitStore.getState().circuit.cols[0];
    expect(col[0]?.kind === 'gate' && col[0].role).toBe('target');
    expect(col[1]?.kind === 'gate' && col[1].role).toBe('control');
    expect(col[2]?.kind === 'gate' && col[2].role).toBe('control');
  });

  it('setMultiGateWires 支持跨线修改并拒绝冲突', () => {
    reset(3);
    useCircuitStore.getState().placeGate(0, 0, 'CNOT');
    expect(useCircuitStore.getState().setMultiGateWires(0, 0, [0], [2])).toBe(true);
    const col = useCircuitStore.getState().circuit.cols[0];
    expect(col[0]?.kind === 'gate' && col[0].role).toBe('control');
    expect(col[1]).toBeNull();
    expect(col[2]?.kind === 'gate' && col[2].role).toBe('target');
    expect(() => simulate(useCircuitStore.getState().circuit)).not.toThrow();

    useCircuitStore.getState().placeGate(0, 1, 'H');
    expect(useCircuitStore.getState().setMultiGateWires(0, 0, [0], [1])).toBe(false);
  });

  it('setParam history:false 不污染撤销栈', () => {
    useCircuitStore.getState().placeGate(0, 0, 'RX');
    const pastLen = useCircuitStore.getState().past.length;
    useCircuitStore.getState().setParam(0, 0, 0.5, { history: true });
    useCircuitStore.getState().setParam(0, 0, 1.0, { history: false });
    useCircuitStore.getState().setParam(0, 0, 1.5, { history: false });
    expect(useCircuitStore.getState().past.length).toBe(pastLen + 1);
    const cell = useCircuitStore.getState().circuit.cols[0][0];
    expect(cell?.kind === 'gate' && cell.param).toBeCloseTo(1.5);
  });
});
