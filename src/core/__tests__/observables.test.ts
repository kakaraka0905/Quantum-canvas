import { describe, expect, it } from 'vitest';
import { buildCircuit } from '../../examples/builder';
import { simulate } from '../simulator';
import { blochVector, hueOfPhase, marginalProbability, phaseOf, reducedDensityMatrix } from '../observables';
import { measureOnce } from '../sampling';

const near = (a: number, b: number, eps = 1e-10) => expect(Math.abs(a - b)).toBeLessThan(eps);

describe('可观测量', () => {
  it('|+⟩ 的布洛赫向量指向 +X', () => {
    const result = simulate(buildCircuit('plus', 1, ['H0']));
    const v = blochVector(result.final.re, result.final.im, 1, 0);
    near(v.x, 1); near(v.y, 0); near(v.z, 0); near(v.r, 1); near(v.purity, 1, 1e-12);
  });

  it('|+i⟩ 的布洛赫向量指向 +Y 且相位 π/2', () => {
    const result = simulate(buildCircuit('plus-i', 1, ['H0', 'S0']));
    const v = blochVector(result.final.re, result.final.im, 1, 0);
    near(v.x, 0); near(v.y, 1); near(v.z, 0);
    near(phaseOf(result.final.re, result.final.im, 1, 0), Math.PI / 2);
    expect(hueOfPhase(Math.PI / 2)).toBe(90);
  });

  it('|1⟩ 的布洛赫向量指向 −Z', () => {
    const circuit = buildCircuit('one', 1, []);
    circuit.initialState = '1';
    const result = simulate(circuit);
    const v = blochVector(result.final.re, result.final.im, 1, 0);
    near(v.z, -1);
  });

  it('Bell 态的约化密度矩阵为 I/2、|r|≈0、纯度 0.5', () => {
    const result = simulate(buildCircuit('Bell', 2, ['H0', 'CX0>1']));
    for (const wire of [0, 1]) {
      const rho = reducedDensityMatrix(result.final.re, result.final.im, 2, wire);
      near(rho.r00, 0.5); near(rho.r11, 0.5); near(rho.r01.re, 0); near(rho.r01.im, 0);
      const v = blochVector(result.final.re, result.final.im, 2, wire);
      near(v.r, 0); near(v.purity, 0.5);
    }
  });

  it('边缘概率求和为 1', () => {
    const result = simulate(buildCircuit('marginal', 3, ['H0', 'CX0>1', 'H2']));
    for (let wire = 0; wire < 3; wire += 1) {
      const [p0, p1] = marginalProbability(result.probabilities, 3, wire);
      near(p0 + p1, 1);
    }
  });

  it('measureOnce 按注入随机数确定性坍缩且不选零概率态', () => {
    const probs = [0.5, 0, 0, 0.5];
    const first = measureOnce(probs, 2, () => 0.2);
    expect(first).toEqual({ index: 0, label: '|00⟩', bits: '00', probability: 0.5 });
    const second = measureOnce(probs, 2, () => 0.8);
    expect(second).toEqual({ index: 3, label: '|11⟩', bits: '11', probability: 0.5 });
  });
});
