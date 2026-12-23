export const GATE_OPS = [
  'I', 'H', 'X', 'Y', 'Z', 'S', 'SDG', 'T', 'TDG',
  'RX', 'RY', 'RZ', 'P', 'CNOT', 'CZ', 'SWAP', 'CCX', 'MEASURE',
] as const;
export type GateOp = (typeof GATE_OPS)[number];

export const DISPLAY_KINDS = ['Chance', 'Bloch', 'Amps', 'Phase', 'Density'] as const;
export type DisplayKind = (typeof DISPLAY_KINDS)[number];

export type CellRole = 'single' | 'control' | 'target';

export interface GateCell {
  kind: 'gate';
  gateId: string;
  op: GateOp;
  role: CellRole;
  param?: number;
}

export interface DisplayCell {
  kind: 'display';
  displayId: string;
  displayKind: DisplayKind;
  wireSpan?: number;
}

export type Cell = GateCell | DisplayCell;

export interface Circuit {
  version: 1;
  name: string;
  qubitCount: number;
  cols: (Cell | null)[][];
  initialState?: string;
  cursor?: number;
}

export const MAX_QUBITS = 10;
export const MAX_COLS = 100;

export function emptyCircuit(qubitCount = 2, name = '未命名线路'): Circuit {
  return {
    version: 1,
    name,
    qubitCount,
    cols: [],
    initialState: '0'.repeat(qubitCount),
  };
}

export function cloneCircuit(circuit: Circuit): Circuit {
  return {
    ...circuit,
    cols: circuit.cols.map((col) => col.map((cell) => (cell ? { ...cell } : null))),
  };
}

let idCounter = 0;
export function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export interface GateGroupEntry {
  wire: number;
  cell: GateCell;
}

export function gateGroupAt(circuit: Circuit, col: number, gateId: string): GateGroupEntry[] {
  const column = circuit.cols[col];
  if (!column) return [];
  const result: GateGroupEntry[] = [];
  column.forEach((cell, wire) => {
    if (cell?.kind === 'gate' && cell.gateId === gateId) result.push({ wire, cell });
  });
  return result;
}

export function findGateGroup(circuit: Circuit, col: number, wire: number): GateGroupEntry[] {
  const cell = circuit.cols[col]?.[wire];
  return cell?.kind === 'gate' ? gateGroupAt(circuit, col, cell.gateId) : [];
}

export function groupDisplayName(group: GateGroupEntry[]): string {
  return group[0]?.cell.op ?? '';
}

export function toCircuitJSON(circuit: Circuit, pretty = false): string {
  return JSON.stringify(circuit, null, pretty ? 2 : 0);
}
