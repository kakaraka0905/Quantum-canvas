import type { Cell, Circuit, GateOp } from './circuit';

const QASM_NAMES: Partial<Record<GateOp, string>> = {
  I: 'id', H: 'h', X: 'x', Y: 'y', Z: 'z', S: 's', SDG: 'sdg', T: 't', TDG: 'tdg',
  RX: 'rx', RY: 'ry', RZ: 'rz', P: 'p', CNOT: 'cx', CZ: 'cz', SWAP: 'swap', CCX: 'ccx',
};

const PY_NAMES: Partial<Record<GateOp, string>> = {
  I: 'id', H: 'h', X: 'x', Y: 'y', Z: 'z', S: 's', SDG: 'sdg', T: 't', TDG: 'tdg',
  RX: 'rx', RY: 'ry', RZ: 'rz', P: 'p', CNOT: 'cx', CZ: 'cz', SWAP: 'swap', CCX: 'ccx',
};

export function formatAngle(theta: number): string {
  if (!Number.isFinite(theta)) return '0';
  if (Math.abs(theta) < 1e-12) return '0';
  const ratio = theta / Math.PI;
  const sign = ratio < 0 ? '-' : '';
  const positive = Math.abs(ratio);
  for (let q = 1; q <= 16; q += 1) {
    const p = Math.round(positive * q);
    if (p > 0 && Math.abs(positive - p / q) < 1e-10) {
      const numerator = p === 1 ? 'pi' : `${p}*pi`;
      return `${sign}${q === 1 ? numerator : `${numerator}/${q}`}`;
    }
  }
  return theta.toFixed(4);
}

function groupCells(col: (Cell | null)[]): { op: GateOp; param?: number; controls: number[]; targets: number[]; singles: number[] }[] {
  const groups = new Map<string, { op: GateOp; param?: number; controls: number[]; targets: number[]; singles: number[] }>();
  col.forEach((cell, wire) => {
    if (!cell || cell.kind !== 'gate') return;
    const group = groups.get(cell.gateId) ?? { op: cell.op, param: cell.param, controls: [], targets: [], singles: [] };
    if (cell.role === 'control') group.controls.push(wire);
    if (cell.role === 'target') group.targets.push(wire);
    if (cell.role === 'single') group.singles.push(wire);
    groups.set(cell.gateId, group);
  });
  return [...groups.values()];
}

export function toOpenQASM3(circuit: Circuit): string {
  const lines = [
    'OPENQASM 3.0;',
    'include "stdgates.inc";',
    '',
    `qubit[${circuit.qubitCount}] q;`,
    `bit[${circuit.qubitCount}] c;`,
    '',
    `// ${circuit.name} · Quantum Canvas`,
  ];
  if (circuit.initialState && /[1]/.test(circuit.initialState)) {
    circuit.initialState.split('').forEach((bit, wire) => {
      if (bit === '1') lines.push(`x q[${wire}]; // 初态制备`);
    });
  }
  circuit.cols.forEach((col, colIndex) => {
    const displays = col.filter((cell): cell is Extract<Cell, { kind: 'display' }> => cell !== null && cell.kind === 'display');
    if (displays.length) lines.push(`// 列 ${colIndex + 1}: 显示工具 ${displays.map((d) => d.displayKind).join(', ')}（导出时忽略）`);
    for (const group of groupCells(col)) {
      const name = QASM_NAMES[group.op];
      if (!name) {
        lines.push(`// 列 ${colIndex + 1}: ${group.op} 无导出表示`);
        continue;
      }
      const qubits = [...group.controls, ...group.targets, ...group.singles].map((w) => `q[${w}]`).join(', ');
      if (['RX', 'RY', 'RZ', 'P'].includes(group.op)) {
        lines.push(`${name}(${formatAngle(group.param ?? 0)}) ${qubits};`);
      } else {
        lines.push(`${name} ${qubits};`);
      }
    }
  });
  return lines.join('\n') + '\n';
}

export function toQiskitPython(circuit: Circuit): string {
  const lines = [
    'from math import pi',
    'from qiskit import QuantumCircuit',
    '',
    `qc = QuantumCircuit(${circuit.qubitCount}, ${circuit.qubitCount}, name="${circuit.name.replace(/"/g, "'")}")`,
  ];
  if (circuit.initialState && /[1]/.test(circuit.initialState)) {
    circuit.initialState.split('').forEach((bit, wire) => {
      if (bit === '1') lines.push(`qc.x(${wire})  # 初态制备`);
    });
  }
  circuit.cols.forEach((col, colIndex) => {
    const displays = col.filter((cell): cell is Extract<Cell, { kind: 'display' }> => cell !== null && cell.kind === 'display');
    if (displays.length) lines.push(`# 列 ${colIndex + 1}: 显示工具 ${displays.map((d) => d.displayKind).join(', ')}（导出时忽略）`);
    for (const group of groupCells(col)) {
      const name = PY_NAMES[group.op];
      if (!name) {
        lines.push(`# 列 ${colIndex + 1}: ${group.op} 无导出表示`);
        continue;
      }
      const wires = [...group.controls, ...group.targets, ...group.singles];
      const args = ['RX', 'RY', 'RZ', 'P'].includes(group.op)
        ? [formatAngle(group.param ?? 0), ...wires.map(String)]
        : wires.map(String);
      lines.push(`qc.${name}(${args.join(', ')})`);
    }
  });
  lines.push('', '# 理想态向量模拟；采样请使用 qc.measure_all() 与后端执行');
  return lines.join('\n') + '\n';
}
