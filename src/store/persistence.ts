import type { Circuit } from '../core/circuit';
import { fromCircuitJSON } from '../core/validate';

export type Theme = 'dark' | 'light';

export interface PersistedState {
  circuit: Circuit;
  theme: Theme;
  shots: number;
  seed: number;
}

const STORAGE_KEY = 'quantum-canvas:state:v1';

export function loadPersisted(): Partial<PersistedState> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState> & { circuitJSON?: string };
    const result: Partial<PersistedState> = {};
    if (parsed.circuitJSON) result.circuit = fromCircuitJSON(parsed.circuitJSON);
    else if (parsed.circuit) result.circuit = fromCircuitJSON(JSON.stringify(parsed.circuit));
    if (parsed.theme === 'dark' || parsed.theme === 'light') result.theme = parsed.theme;
    if (typeof parsed.shots === 'number') result.shots = Math.max(16, Math.min(8192, parsed.shots));
    if (typeof parsed.seed === 'number') result.seed = parsed.seed;
    return result;
  } catch {
    return null;
  }
}

export function savePersisted(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      circuitJSON: JSON.stringify(state.circuit),
      theme: state.theme,
      shots: state.shots,
      seed: state.seed,
    }));
  } catch {
    // 隐私模式下 localStorage 不可用，静默降级为不持久化。
  }
}
