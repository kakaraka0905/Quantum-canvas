import { describe, expect, it } from 'vitest';
import { c, dagger, matMul } from '../complex';
import { FIXED_GATE_MATRICES, H, RX, RY, RZ, P, X, Y, Z, gateMatrix } from '../matrices';
import { compileColumn } from '../gates';
import { buildCircuit } from '../../examples/builder';

const approx = (actual: number, expected: number, eps = 1e-12) => expect(Math.abs(actual - expected)).toBeLessThan(eps);

describe('门矩阵', () => {
  it.each(['I', 'H', 'X', 'Y', 'Z', 'S', 'SDG', 'T', 'TDG'])('%s 满足 U†U = I', (op) => {
    const m = FIXED_GATE_MATRICES[op];
    const product = matMul(dagger(m), m);
    const identity = FIXED_GATE_MATRICES.I;
    for (const [a, b] of [
      [product.m00, identity.m00], [product.m01, identity.m01],
      [product.m10, identity.m10], [product.m11, identity.m11],
    ] as const) {
      approx(a.re, b.re);
      approx(a.im, b.im);
    }
  });

  it('H 把 |0⟩ 变成 (|0⟩+|1⟩)/√2', () => {
    approx(H.m00.re, 1 / Math.sqrt(2));
    approx(H.m11.re, -1 / Math.sqrt(2));
  });

  it('旋转门解析式正确', () => {
    const theta = 0.7;
    approx(RX(theta).m00.re, Math.cos(theta / 2));
    approx(RX(theta).m01.im, -Math.sin(theta / 2));
    approx(RY(theta).m10.re, Math.sin(theta / 2));
    approx(RZ(theta).m00.re, Math.cos(theta / 2));
    approx(RZ(theta).m00.im, -Math.sin(theta / 2));
    approx(P(theta).m11.im, Math.sin(theta));
  });

  it('gateMatrix 对多比特门与非法门抛出明确错误', () => {
    expect(() => gateMatrix('CNOT')).toThrow('没有 2×2');
    expect(() => gateMatrix('NOPE' as never)).toThrow();
  });

  it('复数是不可变值', () => {
    const a = c(1, 2);
    const b = c(3, 4);
    expect(a.re).toBe(1);
    expect(b.im).toBe(4);
    expect(X.m01.re).toBe(1);
    expect(Y.m01.im).toBe(-1);
    expect(Y.m10.im).toBe(1);
    expect(Z.m11.re).toBe(-1);
  });
});

describe('列编译', () => {
  it('单比特门按行生成指令', () => {
    const circuit = buildCircuit('t', 3, ['H0 Z2']);
    expect(compileColumn(circuit.cols[0], 3)).toEqual([
      { type: 'single', op: 'H', target: 0, param: undefined },
      { type: 'single', op: 'Z', target: 2, param: undefined },
    ]);
  });

  it('受控门与 SWAP 编译为多比特指令', () => {
    const cx = buildCircuit('t', 3, ['CX0>2']);
    expect(compileColumn(cx.cols[0], 3)).toEqual([
      { type: 'controlled', op: 'CNOT', controls: [0], target: 2, param: undefined },
    ]);
    const ccx = buildCircuit('t', 3, ['CCX0,1>2']);
    expect(compileColumn(ccx.cols[0], 3)).toEqual([
      { type: 'controlled', op: 'CCX', controls: [0, 1], target: 2, param: undefined },
    ]);
    const swap = buildCircuit('t', 2, ['SWAP0-1']);
    expect(compileColumn(swap.cols[0], 2)).toEqual([{ type: 'swap', a: 0, b: 1 }]);
  });

  it('显示工具不生成指令', () => {
    const circuit = buildCircuit('t', 2, ['D:Chance:0 H1']);
    expect(compileColumn(circuit.cols[0], 2)).toEqual([
      { type: 'single', op: 'H', target: 1, param: undefined },
    ]);
  });
});
