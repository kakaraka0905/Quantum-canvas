import type { Cell, GateOp } from './circuit';

export type Instruction =
  | { type: 'single'; op: GateOp; target: number; param?: number }
  | { type: 'controlled'; op: GateOp; controls: number[]; target: number; param?: number }
  | { type: 'swap'; a: number; b: number };

export function compileColumn(cells: (Cell | null)[], qubitCount: number): Instruction[] {
  const groups = new Map<string, { wire: number; op: GateOp; role: string; param?: number }[]>();
  cells.forEach((cell, wire) => {
    if (!cell || cell.kind !== 'gate') return;
    const list = groups.get(cell.gateId) ?? [];
    list.push({ wire, op: cell.op, role: cell.role, param: cell.param });
    groups.set(cell.gateId, list);
  });

  const instructions: Instruction[] = [];
  for (const group of groups.values()) {
    const op = group[0].op;
    const param = group[0].param;
    const controls = group.filter((entry) => entry.role === 'control').map((entry) => entry.wire).sort((a, b) => a - b);
    const targets = group.filter((entry) => entry.role === 'target').map((entry) => entry.wire).sort((a, b) => a - b);
    const singles = group.filter((entry) => entry.role === 'single').map((entry) => entry.wire);
    if (op === 'SWAP' && targets.length === 2) {
      instructions.push({ type: 'swap', a: targets[0], b: targets[1] });
    } else if (controls.length > 0 && targets.length === 1) {
      instructions.push({ type: 'controlled', op, controls, target: targets[0], param });
    } else if (singles.length === 1) {
      instructions.push({ type: 'single', op, target: singles[0], param });
    } else if (qubitCount > 0) {
      // 非法组合会在 validateCircuit 中被拦截；此处跳过以免越界写入。
    }
  }
  return instructions.sort((a, b) => {
    const aWire = a.type === 'swap' ? a.a : a.type === 'single' ? a.target : Math.min(...a.controls, a.target);
    const bWire = b.type === 'swap' ? b.a : b.type === 'single' ? b.target : Math.min(...b.controls, b.target);
    return aWire - bWire;
  });
}
