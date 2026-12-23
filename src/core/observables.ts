import { type Complex, c } from './complex';
import { gateMatrix } from './matrices';

export interface Density2 {
  r00: number;
  r01: Complex;
  r10: Complex;
  r11: number;
  purity: number;
}

export interface BlochVector {
  x: number;
  y: number;
  z: number;
  r: number;
  purity: number;
}

export function probabilitiesOf(re: Float64Array, im: Float64Array): number[] {
  const out = new Array<number>(re.length);
  for (let i = 0; i < re.length; i += 1) out[i] = re[i] * re[i] + im[i] * im[i];
  return out;
}

export function marginalProbability(probabilities: number[], qubitCount: number, target: number): [number, number] {
  const stride = 2 ** (qubitCount - 1 - target);
  let p0 = 0;
  let p1 = 0;
  for (let i = 0; i < probabilities.length; i += 1) {
    if ((Math.floor(i / stride) & 1) === 0) p0 += probabilities[i];
    else p1 += probabilities[i];
  }
  return [p0, p1];
}

export function reducedDensityMatrix(re: Float64Array, im: Float64Array, qubitCount: number, target: number): Density2 {
  const stride = 2 ** (qubitCount - 1 - target);
  let r00 = 0;
  let r11 = 0;
  let r01re = 0;
  let r01im = 0;
  for (let i = 0; i < re.length; i += 2 * stride) {
    for (let j = 0; j < stride; j += 1) {
      const i0 = i + j;
      const i1 = i0 + stride;
      r00 += re[i0] * re[i0] + im[i0] * im[i0];
      r11 += re[i1] * re[i1] + im[i1] * im[i1];
      // ρ01 = Σ ψ(0) · conj(ψ(1)) = (re0 + i im0)(re1 - i im1)
      r01re += re[i0] * re[i1] + im[i0] * im[i1];
      r01im += im[i0] * re[i1] - re[i0] * im[i1];
    }
  }
  const r01 = c(r01re, r01im);
  const purity = r00 * r00 + r11 * r11 + 2 * (r01re * r01re + r01im * r01im);
  return { r00, r01, r10: c(r01re, -r01im), r11, purity };
}

export function blochVector(re: Float64Array, im: Float64Array, qubitCount: number, target: number): BlochVector {
  const rho = reducedDensityMatrix(re, im, qubitCount, target);
  const x = 2 * rho.r01.re;
  const y = -2 * rho.r01.im;
  const z = rho.r00 - rho.r11;
  return { x, y, z, r: Math.min(1, Math.sqrt(x * x + y * y + z * z)), purity: rho.purity };
}

/** 相对相位 arg(β/α)，单位弧度，范围 (-π, π]。 */
export function phaseOf(re: Float64Array, im: Float64Array, qubitCount: number, target: number): number {
  const rho = reducedDensityMatrix(re, im, qubitCount, target);
  return -Math.atan2(rho.r01.im, rho.r01.re);
}

export function hueOfPhase(phase: number): number {
  const normalized = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
  return Math.round(normalized * 360);
}

export function basisLabel(index: number, qubitCount: number): string {
  return `|${index.toString(2).padStart(qubitCount, '0')}⟩`;
}

/** 单比特门作用在指定量子位后的精确态，供测试与教学对照使用。 */
export function applySingleToState(
  re: Float64Array,
  im: Float64Array,
  qubitCount: number,
  target: number,
  op: Parameters<typeof gateMatrix>[0],
  param?: number,
): { re: Float64Array; im: Float64Array } {
  const nextRe = Float64Array.from(re);
  const nextIm = Float64Array.from(im);
  const m = gateMatrix(op, param);
  const stride = 2 ** (qubitCount - 1 - target);
  for (let i = 0; i < nextRe.length; i += 2 * stride) {
    for (let j = 0; j < stride; j += 1) {
      const i0 = i + j;
      const i1 = i0 + stride;
      const a0 = c(nextRe[i0], nextIm[i0]);
      const a1 = c(nextRe[i1], nextIm[i1]);
      const n0re = m.m00.re * a0.re - m.m00.im * a0.im + m.m01.re * a1.re - m.m01.im * a1.im;
      const n0im = m.m00.re * a0.im + m.m00.im * a0.re + m.m01.re * a1.im + m.m01.im * a1.re;
      const n1re = m.m10.re * a0.re - m.m10.im * a0.im + m.m11.re * a1.re - m.m11.im * a1.im;
      const n1im = m.m10.re * a0.im + m.m10.im * a0.re + m.m11.re * a1.im + m.m11.im * a1.re;
      nextRe[i0] = n0re; nextIm[i0] = n0im;
      nextRe[i1] = n1re; nextIm[i1] = n1im;
    }
  }
  return { re: nextRe, im: nextIm };
}
