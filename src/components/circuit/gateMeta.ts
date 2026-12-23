import type { GateOp } from '../../core/circuit';

export const GATE_LABELS: Record<GateOp, string> = {
  I: 'I', H: 'H', X: 'X', Y: 'Y', Z: 'Z', S: 'S', SDG: 'S†', T: 'T', TDG: 'T†',
  RX: 'RX', RY: 'RY', RZ: 'RZ', P: 'P', CNOT: 'CX', CZ: 'CZ', SWAP: 'SWAP', CCX: 'CCX', MEASURE: 'M',
};

export function gateColor(op: GateOp): string {
  if (op === 'S' || op === 'SDG' || op === 'T' || op === 'TDG' || op === 'P' || op === 'RZ') return 'var(--gate-phase)';
  if (op === 'RX' || op === 'RY') return 'var(--gate-rotate)';
  if (op === 'CNOT' || op === 'CZ' || op === 'SWAP' || op === 'CCX') return 'var(--gate-control)';
  if (op === 'MEASURE') return 'var(--gate-display)';
  return 'var(--gate-single)';
}
