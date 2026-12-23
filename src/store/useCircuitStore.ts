import { create } from 'zustand';
import {
  cloneCircuit,
  emptyCircuit,
  findGateGroup,
  nextId,
  type Cell,
  type Circuit,
  type DisplayKind,
  type GateCell,
  type GateOp,
} from '../core/circuit';
import { isParameterized } from '../core/matrices';
import { validateCircuit } from '../core/validate';
import { fromShareHash } from '../core/share';
import { DEFAULT_EXAMPLE } from '../examples';
import { loadPersisted } from './persistence';

export interface GridPos { col: number; wire: number }

interface CircuitStore {
  circuit: Circuit;
  past: Circuit[];
  future: Circuit[];
  selected: GridPos | null;
  stepCursor: number;
  shots: number;
  seed: number;
  setCircuit: (circuit: Circuit, options?: { history?: boolean }) => void;
  placeGate: (col: number, wire: number, op: GateOp) => boolean;
  placeDisplay: (col: number, wire: number, kind: DisplayKind) => boolean;
  moveAt: (from: GridPos, to: GridPos) => boolean;
  removeAt: (col: number, wire: number) => boolean;
  setQubitCount: (count: number) => void;
  setParam: (col: number, wire: number, param: number, options?: { history?: boolean }) => void;
  flipMultiGate: (col: number, wire: number) => boolean;
  setMultiGateWires: (col: number, wire: number, controls: number[], targets: number[]) => boolean;
  setInitialState: (state: string) => void;
  rename: (name: string) => void;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  select: (pos: GridPos | null) => void;
  setCursor: (cursor: number) => void;
  setShots: (shots: number) => void;
  setSeed: (seed: number) => void;
}

const HISTORY_LIMIT = 50;

function ensureColumn(circuit: Circuit, col: number): Circuit {
  if (col < circuit.cols.length) return circuit;
  const cols = circuit.cols.map((c) => [...c]);
  while (cols.length <= col) cols.push(Array<Cell | null>(circuit.qubitCount).fill(null));
  return { ...circuit, cols };
}

function multiCells(op: GateOp, wire: number, n: number): { controls: number[]; targets: number[] } | null {
  const partner = wire + 1 < n ? wire + 1 : wire - 1;
  if (op === 'CNOT' || op === 'CZ') {
    return partner < 0 ? null : { controls: [wire], targets: [partner] };
  }
  if (op === 'SWAP') return partner < 0 ? null : { controls: [], targets: [wire, partner] };
  if (op === 'CCX') {
    for (let start = 0; start + 2 < n; start += 1) {
      const window = [start, start + 1, start + 2];
      if (window.includes(wire)) return { controls: [window[0], window[1]], targets: [window[2]] };
    }
  }
  return null;
}

function makeSingle(op: GateOp): GateCell {
  return {
    kind: 'gate',
    gateId: nextId('gate'),
    op,
    role: 'single',
    ...(isParameterized(op) ? { param: Math.PI / 2 } : {}),
  };
}

function initialValues(): { circuit: Circuit; shots: number; seed: number } {
  const saved = typeof window === 'undefined' ? null : loadPersisted();
  const shared = typeof window === 'undefined' ? null : fromShareHash(window.location.hash);
  const circuit = shared ?? saved?.circuit ?? cloneCircuit(DEFAULT_EXAMPLE.circuit);
  return {
    circuit: { ...circuit, cursor: shared?.cursor ?? circuit.cursor ?? circuit.cols.length },
    shots: saved?.shots ?? 1024,
    seed: saved?.seed ?? 42,
  };
}

const initial = initialValues();

export const useCircuitStore = create<CircuitStore>((set, get) => ({
  circuit: initial.circuit,
  past: [],
  future: [],
  selected: null,
  stepCursor: Math.min(initial.circuit.cursor ?? initial.circuit.cols.length, initial.circuit.cols.length),
  shots: initial.shots,
  seed: initial.seed,

  setCircuit: (circuit, options) => set((state) => {
    const cloned = cloneCircuit(circuit);
    return {
      circuit: cloned,
      past: options?.history === false ? state.past : [...state.past, state.circuit].slice(-HISTORY_LIMIT),
      future: options?.history === false ? [] : [],
      selected: null,
      stepCursor: Math.min(cloned.cursor ?? cloned.cols.length, cloned.cols.length),
    };
  }),

  placeGate: (col, wire, op) => {
    const state = get();
    const n = state.circuit.qubitCount;
    let positions: { wire: number; cell: GateCell }[] = [];
    if (op === 'CNOT' || op === 'CZ' || op === 'CCX' || op === 'SWAP') {
      const spec = multiCells(op, wire, n);
      if (!spec) return false;
      const gateId = nextId('gate');
      positions = [
        ...spec.controls.map((w) => ({ wire: w, cell: { kind: 'gate' as const, gateId, op, role: 'control' as const } })),
        ...spec.targets.map((w) => ({ wire: w, cell: { kind: 'gate' as const, gateId, op, role: 'target' as const } })),
      ];
    } else {
      positions = [{ wire, cell: makeSingle(op) }];
    }
    if (positions.some((p) => p.wire < 0 || p.wire >= n)) return false;
    const next = ensureColumn(cloneCircuit(state.circuit), col);
    const overwritten = new Set(positions.map((p) => p.wire));
    const staleGroups = new Set<string>();
    overwritten.forEach((wire) => {
      const cell = next.cols[col][wire];
      if (cell?.kind === 'gate') staleGroups.add(cell.gateId);
    });
    next.cols[col].forEach((cell, wire) => {
      if (cell?.kind === 'gate' && staleGroups.has(cell.gateId)) next.cols[col][wire] = null;
    });
    positions.forEach((p) => { next.cols[col][p.wire] = p.cell; });
    if (validateCircuit(next).length > 0) return false;
    set({ circuit: next, past: [...state.past, state.circuit].slice(-HISTORY_LIMIT), future: [], selected: { col, wire }, stepCursor: next.cols.length });
    return true;
  },

  placeDisplay: (col, wire, kind) => {
    const state = get();
    if (wire < 0 || wire >= state.circuit.qubitCount) return false;
    const next = ensureColumn(cloneCircuit(state.circuit), col);
    next.cols[col][wire] = { kind: 'display', displayId: nextId('display'), displayKind: kind };
    set({ circuit: next, past: [...state.past, state.circuit].slice(-HISTORY_LIMIT), future: [], selected: { col, wire }, stepCursor: next.cols.length });
    return true;
  },

  moveAt: (from, to) => {
    const state = get();
    const n = state.circuit.qubitCount;
    const source = state.circuit.cols[from.col]?.[from.wire];
    if (!source) return false;
    const next = ensureColumn(cloneCircuit(state.circuit), to.col);
    const entries = source.kind === 'gate'
      ? findGateGroup(next, from.col, from.wire)
      : [{ wire: from.wire, cell: source }];
    const dCol = to.col - from.col;
    const dWire = to.wire - from.wire;
    if (dCol === 0 && dWire === 0) return true;
    const ownWires = new Set(entries.map((e) => e.wire));
    const moves = entries.map((entry) => ({
      fromWire: entry.wire,
      toWire: entry.wire + dWire,
      toCol: from.col + dCol,
      cell: entry.cell,
    }));
    const targetWires = new Set(moves.map((m) => m.toWire));
    if (moves.some((m) => m.toCol < 0 || m.toWire < 0 || m.toWire >= n)) return false;
    if (moves.some((m) => {
      const occupant = next.cols[m.toCol]?.[m.toWire];
      return occupant && !(from.col === m.toCol && ownWires.has(m.toWire));
    })) return false;
    if (targetWires.size !== moves.length) return false;
    entries.forEach((entry) => { next.cols[from.col][entry.wire] = null; });
    moves.forEach((m) => { next.cols[m.toCol][m.toWire] = m.cell; });
    if (validateCircuit(next).length > 0) return false;
    set({ circuit: next, past: [...state.past, state.circuit].slice(-HISTORY_LIMIT), future: [], selected: to, stepCursor: next.cols.length });
    return true;
  },

  removeAt: (col, wire) => {
    const state = get();
    const cell = state.circuit.cols[col]?.[wire];
    if (!cell) return false;
    const next = cloneCircuit(state.circuit);
    const entries = cell.kind === 'gate' ? findGateGroup(next, col, wire) : [{ wire, cell }];
    entries.forEach((entry) => { next.cols[col][entry.wire] = null; });
    set({ circuit: next, past: [...state.past, state.circuit].slice(-HISTORY_LIMIT), future: [], selected: null, stepCursor: next.cols.length });
    return true;
  },

  setQubitCount: (count) => {
    const state = get();
    if (!Number.isInteger(count) || count < 1 || count > 10) return;
    const cols = state.circuit.cols.map((col, colIndex) => {
      const drop = new Set<number>();
      col.forEach((cell, wire) => {
        if (!cell || wire < count) return;
        if (cell.kind === 'gate') findGateGroup(state.circuit, colIndex, wire).forEach((e) => drop.add(e.wire));
        else drop.add(wire);
      });
      return Array.from({ length: count }, (_, wire) => (drop.has(wire) ? null : col[wire] ?? null));
    });
    const circuit: Circuit = {
      ...state.circuit,
      qubitCount: count,
      cols,
      initialState: state.circuit.initialState && state.circuit.initialState.length >= count
        ? state.circuit.initialState.slice(0, count)
        : '0'.repeat(count),
    };
    set({ circuit, past: [...state.past, state.circuit].slice(-HISTORY_LIMIT), future: [], selected: null, stepCursor: circuit.cols.length });
  },

  setParam: (col, wire, param, options) => {
    const state = get();
    const next = cloneCircuit(state.circuit);
    const cell = next.cols[col]?.[wire];
    if (cell?.kind === 'gate' && isParameterized(cell.op)) {
      cell.param = param;
      if (options?.history === false) {
        set({ circuit: next, stepCursor: next.cols.length });
      } else {
        set({ circuit: next, past: [...state.past, state.circuit].slice(-HISTORY_LIMIT), future: [], stepCursor: next.cols.length });
      }
    }
  },

  flipMultiGate: (col, wire) => {
    const state = get();
    const source = state.circuit.cols[col]?.[wire];
    if (!source || source.kind !== 'gate') return false;
    const next = cloneCircuit(state.circuit);
    const group = findGateGroup(next, col, wire).sort((a, b) => a.wire - b.wire);
    if (source.op === 'CNOT' || source.op === 'CZ') {
      if (group.length !== 2) return false;
      const [a, b] = group;
      const roleA = a.cell.role;
      a.cell.role = b.cell.role;
      b.cell.role = roleA;
    } else if (source.op === 'CCX') {
      if (group.length !== 3) return false;
      const targetIdx = group.findIndex((entry) => entry.cell.role === 'target');
      if (targetIdx === -1) return false;
      const nextTargetIdx = (targetIdx + 1) % 3;
      group.forEach((entry, idx) => {
        entry.cell.role = idx === nextTargetIdx ? 'target' : 'control';
      });
    } else {
      return false;
    }
    if (validateCircuit(next).length > 0) return false;
    set({ circuit: next, past: [...state.past, state.circuit].slice(-HISTORY_LIMIT), future: [], stepCursor: next.cols.length });
    return true;
  },

  setMultiGateWires: (col, wire, controls, targets) => {
    const state = get();
    const n = state.circuit.qubitCount;
    const source = state.circuit.cols[col]?.[wire];
    if (!source || source.kind !== 'gate') return false;
    if (!['CNOT', 'CZ', 'SWAP', 'CCX'].includes(source.op)) return false;
    const allWires = [...controls, ...targets];
    if (allWires.some((w) => !Number.isInteger(w) || w < 0 || w >= n)) return false;
    if (new Set(allWires).size !== allWires.length) return false;
    const next = cloneCircuit(state.circuit);
    const group = findGateGroup(next, col, wire);
    const gateId = source.gateId;
    const op = source.op;
    if (allWires.some((w) => {
      const occupant = next.cols[col]?.[w];
      return occupant && !(occupant.kind === 'gate' && occupant.gateId === gateId);
    })) return false;
    group.forEach((entry) => { next.cols[col][entry.wire] = null; });
    controls.forEach((w) => { next.cols[col][w] = { kind: 'gate', gateId, op, role: 'control' }; });
    targets.forEach((w) => { next.cols[col][w] = { kind: 'gate', gateId, op, role: 'target' }; });
    if (validateCircuit(next).length > 0) return false;
    set({
      circuit: next,
      past: [...state.past, state.circuit].slice(-HISTORY_LIMIT),
      future: [],
      selected: { col, wire: targets[0] ?? controls[0] },
      stepCursor: next.cols.length,
    });
    return true;
  },

  setInitialState: (value) => {
    const state = get();
    if (!/^[01]+$/.test(value) || value.length !== state.circuit.qubitCount) return;
    set({
      circuit: { ...state.circuit, initialState: value },
      past: [...state.past, state.circuit].slice(-HISTORY_LIMIT),
      future: [],
      stepCursor: state.circuit.cols.length,
    });
  },

  rename: (name) => set((state) => ({ circuit: { ...state.circuit, name } })),

  clear: () => {
    const state = get();
    set({
      circuit: emptyCircuit(state.circuit.qubitCount, state.circuit.name),
      past: [...state.past, state.circuit].slice(-HISTORY_LIMIT),
      future: [],
      selected: null,
      stepCursor: 0,
    });
  },

  undo: () => set((state) => {
    if (state.past.length === 0) return state;
    const previous = state.past[state.past.length - 1];
    return {
      circuit: previous,
      past: state.past.slice(0, -1),
      future: [state.circuit, ...state.future].slice(0, HISTORY_LIMIT),
      stepCursor: Math.min(state.stepCursor, previous.cols.length),
      selected: null,
    };
  }),

  redo: () => set((state) => {
    if (state.future.length === 0) return state;
    const next = state.future[0];
    return {
      circuit: next,
      past: [...state.past, state.circuit].slice(-HISTORY_LIMIT),
      future: state.future.slice(1),
      stepCursor: Math.min(state.stepCursor, next.cols.length),
      selected: null,
    };
  }),

  select: (pos) => set({ selected: pos }),

  setCursor: (cursor) => set((state) => ({
    stepCursor: Math.max(0, Math.min(state.circuit.cols.length, cursor)),
  })),

  setShots: (shots) => set({ shots: Math.max(16, Math.min(8192, Math.round(shots))) }),
  setSeed: (seed) => set({ seed: Math.round(seed) }),
}));
