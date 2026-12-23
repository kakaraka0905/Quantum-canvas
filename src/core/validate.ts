import { DISPLAY_KINDS, GATE_OPS, MAX_COLS, MAX_QUBITS, type Circuit, type GateCell } from './circuit';
import { isParameterized } from './matrices';

export interface ValidationIssue {
  col: number;
  wire?: number;
  message: string;
}

const MULTI_OPS: Record<string, { controls: number; targets: number }> = {
  CNOT: { controls: 1, targets: 1 },
  CZ: { controls: 1, targets: 1 },
  CCX: { controls: 2, targets: 1 },
  SWAP: { controls: 0, targets: 2 },
};

export function validateCircuit(circuit: Circuit): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const push = (col: number, message: string, wire?: number) => issues.push({ col, wire, message });

  if (circuit.version !== 1) push(-1, `不支持的线路版本 ${String(circuit.version)}`);
  if (typeof circuit.name !== 'string') push(-1, '线路名必须是字符串');
  if (!Number.isInteger(circuit.qubitCount) || circuit.qubitCount < 1 || circuit.qubitCount > MAX_QUBITS) {
    push(-1, `比特数必须为 1–${MAX_QUBITS} 的整数`);
  }
  if (!Array.isArray(circuit.cols)) {
    push(-1, 'cols 必须是数组');
    return issues;
  }
  if (circuit.cols.length > MAX_COLS) push(-1, `列数不能超过 ${MAX_COLS}`);
  if (circuit.initialState !== undefined) {
    const s = circuit.initialState;
    if (typeof s !== 'string' || s.length !== circuit.qubitCount || /[^01]/.test(s)) {
      push(-1, '初始态必须是长度等于比特数的 0/1 字符串');
    }
  }

  circuit.cols.forEach((col, colIndex) => {
    if (!Array.isArray(col) || col.length !== circuit.qubitCount) {
      push(colIndex, `第 ${colIndex + 1} 列长度应为 ${circuit.qubitCount}`);
      return;
    }
    const groups = new Map<string, { wire: number; cell: GateCell }[]>();
    col.forEach((cell, wire) => {
      if (cell === null) return;
      if (!cell || (cell.kind !== 'gate' && cell.kind !== 'display')) {
        push(colIndex, `第 ${wire} 行的格子类型无效`, wire);
        return;
      }
      if (cell.kind === 'display') {
        if (!cell.displayId) push(colIndex, '显示工具缺少 displayId', wire);
        if (!DISPLAY_KINDS.includes(cell.displayKind)) {
          push(colIndex, `未知的显示工具 ${String(cell.displayKind)}`, wire);
        }
        if (cell.wireSpan !== undefined && (!Number.isInteger(cell.wireSpan) || cell.wireSpan < 1 || cell.wireSpan > circuit.qubitCount)) {
          push(colIndex, '显示工具跨越的行数无效', wire);
        }
        return;
      }
      if (!cell.gateId) push(colIndex, '门缺少 gateId', wire);
      if (!GATE_OPS.includes(cell.op)) {
        push(colIndex, `未知的门 ${String(cell.op)}`, wire);
        return;
      }
      if (isParameterized(cell.op) && (typeof cell.param !== 'number' || !Number.isFinite(cell.param))) {
        push(colIndex, `门 ${cell.op} 的参数必须是有限数值`, wire);
      }
      if (!['single', 'control', 'target'].includes(cell.role)) {
        push(colIndex, `门 ${cell.op} 的 role 无效`, wire);
      }
      const key = cell.gateId;
      const group = groups.get(key) ?? [];
      group.push({ wire, cell });
      groups.set(key, group);
    });

    for (const [gateId, group] of groups) {
      const op = group[0].cell.op;
      if (group.some((entry) => entry.cell.op !== op)) {
        push(colIndex, `门组 ${gateId} 内的门类型不一致`, group[0].wire);
        continue;
      }
      const controls = group.filter((entry) => entry.cell.role === 'control').length;
      const targets = group.filter((entry) => entry.cell.role === 'target').length;
      const singles = group.filter((entry) => entry.cell.role === 'single').length;
      const spec = MULTI_OPS[op];
      if (spec) {
        if (controls !== spec.controls || targets !== spec.targets) {
          push(colIndex, `${op} 需要 ${spec.controls} 个控制点与 ${spec.targets} 个目标点，当前为 ${controls}/${targets}`, group[0].wire);
        }
        if (new Set(group.map((entry) => entry.wire)).size !== group.length) {
          push(colIndex, `${op} 的多个格子落在同一条线上`, group[0].wire);
        }
      } else {
        if (singles !== 1 || group.length !== 1) {
          push(colIndex, `${op} 是单比特门，只能出现在一个格子上`, group[0].wire);
        }
      }
    }
  });

  return issues;
}

export function assertValidCircuit(circuit: Circuit): void {
  const issues = validateCircuit(circuit);
  if (issues.length > 0) {
    throw new Error(`非法线路：${issues.map((i) => `列 ${i.col + 1}${i.wire === undefined ? '' : `/线 ${i.wire}`}: ${i.message}`).join('；')}`);
  }
}

export function fromCircuitJSON(json: string): Circuit {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    throw new Error('JSON 解析失败，请检查文件内容是否完整');
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('JSON 根节点必须是线路对象');
  const candidate = parsed as Circuit;
  assertValidCircuit(candidate);
  return candidate;
}
