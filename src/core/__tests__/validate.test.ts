import { describe, expect, it } from 'vitest';
import { buildCircuit } from '../../examples/builder';
import { toCircuitJSON } from '../circuit';
import { assertValidCircuit, fromCircuitJSON, validateCircuit } from '../validate';
import { toShareHash, fromShareHash, shareUrl } from '../share';
import { formatAngle, toOpenQASM3, toQiskitPython } from '../qasm';
import { emptyCircuit } from '../circuit';

describe('线路校验', () => {
  it('合法线路无问题', () => {
    expect(validateCircuit(buildCircuit('Bell', 2, ['H0', 'CX0>1']))).toEqual([]);
  });

  it('拒绝比特数与列数越界', () => {
    const tooMany = emptyCircuit(11);
    expect(validateCircuit(tooMany).some((i) => i.message.includes('比特数'))).toBe(true);
    const long = emptyCircuit(2);
    long.cols = Array.from({ length: 101 }, () => [null, null]);
    expect(validateCircuit(long).some((i) => i.message.includes('列数'))).toBe(true);
  });

  it('拒绝非有限参数与错误 role', () => {
    const circuit = buildCircuit('bad', 1, ['RX0:0.5']);
    const cell = circuit.cols[0][0];
    if (cell?.kind === 'gate') cell.param = Number.NaN;
    expect(validateCircuit(circuit).some((i) => i.message.includes('有限数值'))).toBe(true);
    const badRole = buildCircuit('bad', 1, ['H0']);
    const h = badRole.cols[0][0];
    if (h?.kind === 'gate') h.role = 'target';
    expect(validateCircuit(badRole).some((i) => i.message.includes('单比特门'))).toBe(true);
  });

  it('拒绝受控门控制点与目标重叠', () => {
    const circuit = buildCircuit('bad', 2, ['CX0>0']);
    expect(validateCircuit(circuit).some((i) => i.message.includes('需要') || i.message.includes('同一条线上'))).toBe(true);
  });

  it('拒绝非法初始态与 JSON', () => {
    const circuit = buildCircuit('bad', 2, []);
    circuit.initialState = '02';
    expect(validateCircuit(circuit).some((i) => i.message.includes('初始态'))).toBe(true);
    expect(() => fromCircuitJSON('{oops')).toThrow('JSON 解析失败');
    expect(() => fromCircuitJSON('{}')).toThrow('非法线路');
  });

  it('assertValidCircuit 抛出可读错误', () => {
    expect(() => assertValidCircuit(emptyCircuit(0))).toThrow('非法线路');
  });
});

describe('序列化与分享', () => {
  it('JSON round-trip 保留线路', () => {
    const circuit = buildCircuit('Bell', 2, ['H0', 'CX0>1', 'D:Chance:0']);
    const restored = fromCircuitJSON(toCircuitJSON(circuit));
    expect(restored).toEqual(circuit);
  });

  it('分享链接 round-trip 并拒绝损坏 hash', () => {
    const circuit = buildCircuit('分享', 2, ['H0', 'CX0>1']);
    const hash = toShareHash(circuit);
    expect(hash.startsWith('#c=')).toBe(true);
    expect(fromShareHash(shareUrl(circuit, 'https://example.test/app/'))).toEqual(circuit);
    expect(fromShareHash('https://example.test/#c=!!!')).toBeNull();
    expect(fromShareHash('https://example.test/')).toBeNull();
  });
});

describe('代码导出', () => {
  it('角度格式化为 pi 分数', () => {
    expect(formatAngle(Math.PI / 2)).toBe('pi/2');
    expect(formatAngle(-Math.PI / 4)).toBe('-pi/4');
    expect(formatAngle(3 * Math.PI / 4)).toBe('3*pi/4');
    expect(formatAngle(0)).toBe('0');
  });

  it('QASM 3 与 Qiskit 与门序列一一对应', () => {
    const circuit = buildCircuit('Bell 演示', 2, ['H0', 'D:Chance:0', 'CX0>1', 'D:Bloch:1']);
    const qasm = toOpenQASM3(circuit);
    const python = toQiskitPython(circuit);
    expect(qasm).toContain('OPENQASM 3.0;');
    expect(qasm).toContain('h q[0];');
    expect(qasm).toContain('cx q[0], q[1];');
    expect(qasm).toContain('显示工具 Chance（导出时忽略）');
    expect(python).toContain('from qiskit import QuantumCircuit');
    expect(python).toContain('qc.h(0)');
    expect(python).toContain('qc.cx(0, 1)');
    const param = buildCircuit('P', 1, ['P0:pi/2']);
    expect(toOpenQASM3(param)).toContain('p(pi/2) q[0];');
    expect(toQiskitPython(param)).toContain('qc.p(pi/2, 0)');
  });
});
