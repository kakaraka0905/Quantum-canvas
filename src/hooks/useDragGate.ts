import type { DisplayKind, GateOp } from '../core/circuit';
import type { GridPos } from '../store/useCircuitStore';

export type DragItem =
  | { type: 'gate'; op: GateOp }
  | { type: 'display'; kind: DisplayKind }
  | { type: 'move'; from: GridPos };

let active: DragItem | null = null;
let pointer: DragItem | null = null;
let lastDrop: { key: string; time: number } | null = null;

export const dragItem = {
  get: () => active,
  set: (item: DragItem) => { active = item; },
  clear: () => { active = null; pointer = null; },
  startPointer: (item: DragItem) => { active = item; pointer = item; },
  pointer: () => pointer,
  endPointer: () => {
    const item = pointer;
    pointer = null;
    active = null;
    return item;
  },
  markDrop: (col: number, wire: number) => {
    lastDrop = { key: `${col}-${wire}`, time: Date.now() };
  },
  isRecentDrop: (col: number, wire: number) =>
    lastDrop !== null && lastDrop.key === `${col}-${wire}` && Date.now() - lastDrop.time < 120,
};

export function dragPayload(item: DragItem): string {
  return JSON.stringify(item);
}

export function parseDragPayload(raw: string): DragItem | null {
  try {
    const parsed = JSON.parse(raw) as DragItem;
    if (parsed.type === 'gate' || parsed.type === 'display' || parsed.type === 'move') return parsed;
  } catch {
    return null;
  }
  return null;
}
