import { c, expi, mat, type Matrix2 } from './complex';
import type { GateOp } from './circuit';

const INV_SQRT2 = 1 / Math.sqrt(2);

export const IDENTITY: Matrix2 = mat(c(1), c(0), c(0), c(1));
export const H: Matrix2 = mat(c(INV_SQRT2), c(INV_SQRT2), c(INV_SQRT2), c(-INV_SQRT2));
export const X: Matrix2 = mat(c(0), c(1), c(1), c(0));
export const Y: Matrix2 = mat(c(0), c(0, -1), c(0, 1), c(0));
export const Z: Matrix2 = mat(c(1), c(0), c(0), c(-1));
export const S: Matrix2 = mat(c(1), c(0), c(0), c(0, 1));
export const SDG: Matrix2 = mat(c(1), c(0), c(0), c(0, -1));
export const T: Matrix2 = mat(c(1), c(0), c(0), expi(Math.PI / 4));
export const TDG: Matrix2 = mat(c(1), c(0), c(0), expi(-Math.PI / 4));

export const RX = (theta: number): Matrix2 => {
  const co = Math.cos(theta / 2);
  const si = Math.sin(theta / 2);
  return mat(c(co), c(0, -si), c(0, -si), c(co));
};

export const RY = (theta: number): Matrix2 => {
  const co = Math.cos(theta / 2);
  const si = Math.sin(theta / 2);
  return mat(c(co), c(-si), c(si), c(co));
};

export const RZ = (theta: number): Matrix2 =>
  mat(expi(-theta / 2), c(0), c(0), expi(theta / 2));

export const P = (theta: number): Matrix2 => mat(c(1), c(0), c(0), expi(theta));

export const PARAMETERIZED_OPS: ReadonlySet<GateOp> = new Set<GateOp>(['RX', 'RY', 'RZ', 'P']);

export const isParameterized = (op: GateOp): boolean => PARAMETERIZED_OPS.has(op);

export function gateMatrix(op: GateOp, param = 0): Matrix2 {
  switch (op) {
    case 'I': return IDENTITY;
    case 'H': return H;
    case 'X': return X;
    case 'Y': return Y;
    case 'Z': return Z;
    case 'S': return S;
    case 'SDG': return SDG;
    case 'T': return T;
    case 'TDG': return TDG;
    case 'RX': return RX(param);
    case 'RY': return RY(param);
    case 'RZ': return RZ(param);
    case 'P': return P(param);
    default:
      throw new Error(`门 ${op} 没有 2×2 单比特矩阵表示`);
  }
}

export const FIXED_GATE_MATRICES: Record<string, Matrix2> = {
  I: IDENTITY,
  H,
  X,
  Y,
  Z,
  S,
  SDG,
  T,
  TDG,
};
