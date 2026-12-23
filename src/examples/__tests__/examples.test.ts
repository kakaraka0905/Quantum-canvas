import { describe, expect, it } from 'vitest';
import { validateCircuit } from '../../core/validate';
import { simulate } from '../../core/simulator';
import { toOpenQASM3, toQiskitPython } from '../../core/qasm';
import { EXAMPLES } from '../index';

describe('示例课程一致性', () => {
  it('至少 10 个示例，覆盖四个分组', () => {
    expect(EXAMPLES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(EXAMPLES.map((e) => e.group)).size).toBe(4);
  });

  it.each(EXAMPLES)('$title 线路合法且讲解列不越界', (example) => {
    expect(validateCircuit(example.circuit)).toEqual([]);
    const result = simulate(example.circuit);
    expect(result.diagnostics.normError).toBeLessThan(1e-9);
    example.lesson.forEach((step) => {
      expect(step.atColumn).toBeGreaterThanOrEqual(0);
      expect(step.atColumn).toBeLessThanOrEqual(example.circuit.cols.length);
      expect(step.watch.length).toBeGreaterThan(0);
    });
    expect(toOpenQASM3(example.circuit)).toContain('OPENQASM 3.0;');
    expect(toQiskitPython(example.circuit)).toContain('QuantumCircuit');
  });

  it('关键数值与讲解一致', () => {
    const byId = (id: string) => EXAMPLES.find((example) => example.id === id)!;
    const bell = simulate(byId('bell').circuit);
    expect(bell.probabilities[0]).toBeCloseTo(0.5, 12);
    expect(bell.probabilities[3]).toBeCloseTo(0.5, 12);
    expect(bell.perQubit[0].bloch.r).toBeLessThan(1e-9);

    const ghz = simulate(byId('ghz').circuit);
    expect(ghz.probabilities[0]).toBeCloseTo(0.5, 12);
    expect(ghz.probabilities[7]).toBeCloseTo(0.5, 12);

    const interference = simulate(byId('interference').circuit);
    expect(interference.probabilities[1]).toBeCloseTo(0.25, 12);

    const grover = simulate(byId('grover').circuit);
    expect(grover.probabilities[3]).toBeGreaterThan(0.999);
  });
});
