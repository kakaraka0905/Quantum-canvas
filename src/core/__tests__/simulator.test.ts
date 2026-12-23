import { describe, expect, it } from 'vitest';
import { buildCircuit } from '../../examples/builder';
import { simulate } from '../simulator';
import { sampleCounts } from '../sampling';

const near = (actual: number, expected: number, eps = 1e-12) => expect(Math.abs(actual - expected)).toBeLessThan(eps);
const prob = (circuit: ReturnType<typeof buildCircuit>, index: number) => simulate(circuit).probabilities[index];

const bell = () => buildCircuit('Bell', 2, ['H0', 'CX0>1']);

describe('态向量模拟', () => {
  it('H|0⟩ = (|0⟩+|1⟩)/√2', () => {
    const result = simulate(buildCircuit('H0', 1, ['H0']));
    near(result.final.re[0], 1 / Math.sqrt(2));
    near(result.final.re[1], 1 / Math.sqrt(2));
    near(result.final.im[1], 0);
  });

  it('H|1⟩ = (|0⟩−|1⟩)/√2', () => {
    const circuit = buildCircuit('H1', 1, ['H0']);
    circuit.initialState = '1';
    const result = simulate(circuit);
    near(result.final.re[0], 1 / Math.sqrt(2));
    near(result.final.re[1], -1 / Math.sqrt(2));
  });

  it('Bell 线路得到 (|00⟩+|11⟩)/√2', () => {
    const result = simulate(bell());
    expect(result.steps).toHaveLength(3);
    near(result.probabilities[0], 0.5);
    near(result.probabilities[1], 0);
    near(result.probabilities[2], 0);
    near(result.probabilities[3], 0.5);
    near(result.final.re[0], 1 / Math.sqrt(2));
    near(result.final.re[3], 1 / Math.sqrt(2));
    near(result.diagnostics.normError, 0);
  });

  it('steps[c] 严格是执行完第 c-1 列后的态', () => {
    const result = simulate(bell());
    near(result.steps[0].probabilities[0], 1);
    near(result.steps[1].probabilities[0], 0.5);
    near(result.steps[1].probabilities[2], 0.5);
    near(result.steps[2].probabilities[3], 0.5);
  });

  it('GHZ 态两端各 0.5', () => {
    const result = simulate(buildCircuit('GHZ', 3, ['H0', 'CX0>1', 'CX1>2']));
    near(result.probabilities[0], 0.5);
    near(result.probabilities[7], 0.5);
  });

  it('H⊗H 得到四个等振幅', () => {
    const result = simulate(buildCircuit('HH', 2, ['H0 H1']));
    result.probabilities.forEach((p) => near(p, 0.25));
  });

  it('H–P(φ)–H 干涉概率为 sin²(φ/2)', () => {
    for (const phi of [Math.PI / 3, Math.PI / 2, Math.PI]) {
      const circuit = buildCircuit('干涉', 1, ['H0', `P0:${phi}`, 'H0']);
      near(prob(circuit, 1), Math.sin(phi / 2) ** 2, 1e-12);
    }
  });

  it('大端序：q0 是最高位，X(q2) 作用于索引 1', () => {
    const circuit = buildCircuit('bit order', 3, ['X2']);
    near(prob(circuit, 1), 1);
    const circuit0 = buildCircuit('bit order', 3, ['X0']);
    near(prob(circuit0, 4), 1);
  });

  it('CNOT 对 4 个计算基态作用正确', () => {
    const cases: [string, number][] = [['00', 0], ['01', 1], ['10', 3], ['11', 2]];
    for (const [initial, expected] of cases) {
      const circuit = buildCircuit('CNOT', 2, ['CX0>1']);
      circuit.initialState = initial;
      near(prob(circuit, expected), 1);
    }
  });

  it('SWAP 与 CCX 正确', () => {
    const swap = buildCircuit('swap', 2, ['SWAP0-1']);
    swap.initialState = '01';
    near(prob(swap, 2), 1);
    const ccx = buildCircuit('ccx', 3, ['CCX0,1>2']);
    ccx.initialState = '110';
    near(prob(ccx, 7), 1);
    const ccx2 = buildCircuit('ccx', 3, ['CCX0,1>2']);
    ccx2.initialState = '100';
    near(prob(ccx2, 4), 1);
  });

  it('CZ 只翻转相位', () => {
    const circuit = buildCircuit('CZ', 2, ['H0 H1', 'CZ0>1']);
    const result = simulate(circuit);
    result.probabilities.forEach((p) => near(p, 0.25));
    near(result.final.re[3], -0.5);
  });

  it('全局相位不影响概率', () => {
    const base = buildCircuit('phase', 1, ['H0']);
    const withGlobal = buildCircuit('phase', 1, ['Z0', 'H0']);
    const a = simulate(base).probabilities;
    const b = simulate(withGlobal).probabilities;
    a.forEach((p, i) => near(p, b[i]));
  });

  it('10 比特 100 列规模仍保持归一化', () => {
    const cols = Array.from({ length: 100 }, (_, i) => (i % 2 === 0 ? 'H0' : 'Z0'));
    const result = simulate(buildCircuit('large', 10, cols));
    expect(result.diagnostics.normError).toBeLessThan(1e-9);
    expect(result.steps).toHaveLength(101);
  });
});

describe('采样', () => {
  it('固定 seed 可复现且随 shots 逼近理论概率', () => {
    const probabilities = [0.5, 0, 0, 0.5];
    const a = sampleCounts(probabilities, 1024, 42, 2);
    const b = sampleCounts(probabilities, 1024, 42, 2);
    expect(a).toEqual(b);
    expect((a['|00⟩'] ?? 0) + (a['|11⟩'] ?? 0)).toBe(1024);
    const large = sampleCounts(probabilities, 20000, 7, 2);
    expect(Math.abs((large['|00⟩'] ?? 0) / 20000 - 0.5)).toBeLessThan(0.02);
  });
});
