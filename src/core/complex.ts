export interface Complex {
  re: number;
  im: number;
}

export interface Matrix2 {
  m00: Complex;
  m01: Complex;
  m10: Complex;
  m11: Complex;
}

export const c = (re = 0, im = 0): Complex => ({ re, im });
export const ZERO: Complex = c(0, 0);
export const ONE: Complex = c(1, 0);

export const add = (a: Complex, b: Complex): Complex => c(a.re + b.re, a.im + b.im);
export const sub = (a: Complex, b: Complex): Complex => c(a.re - b.re, a.im - b.im);
export const mul = (a: Complex, b: Complex): Complex =>
  c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const scale = (a: Complex, s: number): Complex => c(a.re * s, a.im * s);
export const conj = (a: Complex): Complex => c(a.re, -a.im);
export const abs2 = (a: Complex): number => a.re * a.re + a.im * a.im;
export const abs = (a: Complex): number => Math.sqrt(abs2(a));
export const arg = (a: Complex): number => Math.atan2(a.im, a.re);
export const expi = (theta: number): Complex => c(Math.cos(theta), Math.sin(theta));
export const isFiniteComplex = (a: Complex): boolean => Number.isFinite(a.re) && Number.isFinite(a.im);

export const mat = (m00: Complex, m01: Complex, m10: Complex, m11: Complex): Matrix2 => ({
  m00,
  m01,
  m10,
  m11,
});

export const matMul = (a: Matrix2, b: Matrix2): Matrix2 =>
  mat(
    add(mul(a.m00, b.m00), mul(a.m01, b.m10)),
    add(mul(a.m00, b.m01), mul(a.m01, b.m11)),
    add(mul(a.m10, b.m00), mul(a.m11, b.m10)),
    add(mul(a.m10, b.m01), mul(a.m11, b.m11)),
  );

export const dagger = (a: Matrix2): Matrix2 => mat(conj(a.m00), conj(a.m10), conj(a.m01), conj(a.m11));
