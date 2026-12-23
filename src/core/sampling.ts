import { basisLabel } from './observables';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CollapseOutcome {
  index: number;
  label: string;
  bits: string;
  probability: number;
}

export function measureOnce(
  probabilities: number[],
  qubitCount?: number,
  rng: () => number = Math.random,
): CollapseOutcome {
  const n = qubitCount ?? Math.log2(probabilities.length);
  let total = 0;
  let lastNonZero = 0;
  for (let i = 0; i < probabilities.length; i += 1) {
    const p = Math.max(0, probabilities[i] ?? 0);
    if (p > 0) {
      total += p;
      lastNonZero = i;
    }
  }
  let chosen = lastNonZero;
  if (total > 0) {
    const u = rng() * total;
    let acc = 0;
    for (let i = 0; i < probabilities.length; i += 1) {
      const p = Math.max(0, probabilities[i] ?? 0);
      if (p <= 0) continue;
      acc += p;
      if (u < acc) {
        chosen = i;
        break;
      }
    }
  }
  return {
    index: chosen,
    label: basisLabel(chosen, n),
    bits: chosen.toString(2).padStart(n, '0'),
    probability: Math.max(0, probabilities[chosen] ?? 0),
  };
}

export function sampleCounts(probabilities: number[], shots: number, seed: number, qubitCount?: number): Record<string, number> {
  const n = qubitCount ?? Math.log2(probabilities.length);
  const cumulative: number[] = [];
  let total = 0;
  for (const p of probabilities) {
    total += Math.max(0, p);
    cumulative.push(total);
  }
  const random = mulberry32(seed);
  const counts: Record<string, number> = {};
  for (let s = 0; s < shots; s += 1) {
    const value = random() * total;
    let lo = 0;
    let hi = cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (value < cumulative[mid]) hi = mid;
      else lo = mid + 1;
    }
    const label = basisLabel(lo, n);
    counts[label] = (counts[label] ?? 0) + 1;
  }
  return counts;
}
