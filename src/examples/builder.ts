import { nextId, type Cell, type Circuit, type DisplayKind, type GateOp } from '../core/circuit';

export type ColumnSpec = string;

export function parseAngle(text: string): number {
  const cleaned = text.replace(/\s+/g, '').toLowerCase();
  const match = /^(-?)(?:(\d+)\*)?pi(?:\/(\d+))?$/.exec(cleaned);
  if (match) {
    const sign = match[1] === '-' ? -1 : 1;
    const numerator = match[2] ? Number(match[2]) : 1;
    const denominator = match[3] ? Number(match[3]) : 1;
    return (sign * numerator * Math.PI) / denominator;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value)) throw new Error(`无法解析角度：${text}`);
  return value;
}

/** 极简课程 DSL：`H0`、`CX0>1`、`CCX0,1>2`、`RX0:pi/2`、`D:Chance:0`。 */
export function buildCircuit(name: string, qubitCount: number, columns: ColumnSpec[]): Circuit {
  const cols = columns.map((spec) => {
    const tokens = spec.split(/\s+/).filter(Boolean);
    const cellMap = new Map<number, Cell>();
    for (const token of tokens) {
      if (token.startsWith('D:')) {
        const parts = token.split(':');
        const wire = Number(parts[2]);
        cellMap.set(wire, {
          kind: 'display',
          displayId: nextId('display'),
          displayKind: parts[1] as DisplayKind,
          wireSpan: 1,
        });
        continue;
      }
      const multi = /^(CX|CZ|CCX)([\d,]+)>(\d+)$/.exec(token);
      if (multi) {
        const gateId = nextId('gate');
        const controls = multi[2].split(',').filter(Boolean).map(Number);
        const target = Number(multi[3]);
        const op = (multi[1] === 'CX' ? 'CNOT' : multi[1]) as GateOp;
        controls.forEach((wire) => cellMap.set(wire, { kind: 'gate', gateId, op, role: 'control' }));
        cellMap.set(target, { kind: 'gate', gateId, op, role: 'target' });
        continue;
      }
      const swap = /^SWAP(\d+)-(\d+)$/.exec(token);
      if (swap) {
        const gateId = nextId('gate');
        cellMap.set(Number(swap[1]), { kind: 'gate', gateId, op: 'SWAP', role: 'target' });
        cellMap.set(Number(swap[2]), { kind: 'gate', gateId, op: 'SWAP', role: 'target' });
        continue;
      }
      const param = /^(RX|RY|RZ|P)(\d+):(.+)$/.exec(token);
      if (param) {
        cellMap.set(Number(param[2]), {
          kind: 'gate', gateId: nextId('gate'), op: param[1] as GateOp, role: 'single', param: parseAngle(param[3]),
        });
        continue;
      }
      const single = /^([A-Z]+)(\d+)$/.exec(token);
      if (single) {
        cellMap.set(Number(single[2]), {
          kind: 'gate', gateId: nextId('gate'), op: single[1] as GateOp, role: 'single',
        });
        continue;
      }
      throw new Error(`无法解析门描述：${token}`);
    }
    return Array.from({ length: qubitCount }, (_, wire) => cellMap.get(wire) ?? null);
  });
  return { version: 1, name, qubitCount, cols, initialState: '0'.repeat(qubitCount) };
}
