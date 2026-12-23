import type { Circuit, GateOp } from './circuit';
import { assertValidCircuit } from './validate';
import { compileColumn, type Instruction } from './gates';
import { gateMatrix } from './matrices';
import {
  blochVector,
  marginalProbability,
  probabilitiesOf,
  reducedDensityMatrix,
  phaseOf,
  type BlochVector,
  type Density2,
} from './observables';
import { sampleCounts } from './sampling';

export interface StepState {
  index: number;
  column: number;
  re: Float64Array;
  im: Float64Array;
  probabilities: number[];
}

export interface QubitState {
  wire: number;
  prob0: number;
  prob1: number;
  bloch: BlochVector;
  phase: number;
  rho: Density2;
}

export interface SimulationResult {
  steps: StepState[];
  final: StepState;
  probabilities: number[];
  perQubit: QubitState[];
  counts?: Record<string, number>;
  diagnostics: { normError: number; warnings: string[] };
}

export interface SimulateOptions {
  shots?: number;
  seed?: number;
  includeCounts?: boolean;
}

export function initialAmplitudes(qubitCount: number, initialState?: string): { re: Float64Array; im: Float64Array } {
  const re = new Float64Array(2 ** qubitCount);
  const im = new Float64Array(2 ** qubitCount);
  const bits = initialState && /^[01]+$/.test(initialState) && initialState.length === qubitCount
    ? initialState
    : '0'.repeat(qubitCount);
  re[parseInt(bits, 2)] = 1;
  return { re, im };
}

type State = { re: Float64Array; im: Float64Array };

function applySingle(state: State, qubitCount: number, target: number, op: GateOp, param?: number): void {
  const m = gateMatrix(op, param);
  const stride = 2 ** (qubitCount - 1 - target);
  const { re, im } = state;
  for (let i = 0; i < re.length; i += 2 * stride) {
    for (let j = 0; j < stride; j += 1) {
      const i0 = i + j;
      const i1 = i0 + stride;
      const r0 = re[i0], im0 = im[i0], r1 = re[i1], im1 = im[i1];
      re[i0] = m.m00.re * r0 - m.m00.im * im0 + m.m01.re * r1 - m.m01.im * im1;
      im[i0] = m.m00.re * im0 + m.m00.im * r0 + m.m01.re * im1 + m.m01.im * r1;
      re[i1] = m.m10.re * r0 - m.m10.im * im0 + m.m11.re * r1 - m.m11.im * im1;
      im[i1] = m.m10.re * im0 + m.m10.im * r0 + m.m11.re * im1 + m.m11.im * r1;
    }
  }
}

function controlMatrixOp(op: GateOp): GateOp {
  if (op === 'CZ') return 'Z';
  if (op === 'CNOT' || op === 'CCX') return 'X';
  return op;
}

function applyControlled(state: State, qubitCount: number, controls: number[], target: number, op: GateOp, param?: number): void {
  const m = gateMatrix(controlMatrixOp(op), param);
  const mask = controls.reduce((acc, wire) => acc | (1 << (qubitCount - 1 - wire)), 0);
  const stride = 2 ** (qubitCount - 1 - target);
  const { re, im } = state;
  for (let i = 0; i < re.length; i += 2 * stride) {
    for (let j = 0; j < stride; j += 1) {
      const i0 = i + j;
      if ((i0 & mask) !== mask) continue;
      const i1 = i0 + stride;
      const r0 = re[i0], im0 = im[i0], r1 = re[i1], im1 = im[i1];
      re[i0] = m.m00.re * r0 - m.m00.im * im0 + m.m01.re * r1 - m.m01.im * im1;
      im[i0] = m.m00.re * im0 + m.m00.im * r0 + m.m01.re * im1 + m.m01.im * r1;
      re[i1] = m.m10.re * r0 - m.m10.im * im0 + m.m11.re * r1 - m.m11.im * im1;
      im[i1] = m.m10.re * im0 + m.m10.im * r0 + m.m11.re * im1 + m.m11.im * r1;
    }
  }
}

function applySwap(state: State, qubitCount: number, a: number, b: number): void {
  const bitA = 1 << (qubitCount - 1 - a);
  const bitB = 1 << (qubitCount - 1 - b);
  const { re, im } = state;
  for (let i = 0; i < re.length; i += 1) {
    if ((i & bitA) !== 0 || (i & bitB) === 0) continue;
    const j = i ^ bitA ^ bitB;
    if (j <= i) continue;
    const tr = re[i], ti = im[i];
    re[i] = re[j]; im[i] = im[j];
    re[j] = tr; im[j] = ti;
  }
}

function applyInstruction(state: State, instruction: Instruction, qubitCount: number): void {
  switch (instruction.type) {
    case 'single':
      if (instruction.op !== 'MEASURE') applySingle(state, qubitCount, instruction.target, instruction.op, instruction.param);
      break;
    case 'controlled':
      applyControlled(state, qubitCount, instruction.controls, instruction.target, instruction.op, instruction.param);
      break;
    case 'swap':
      applySwap(state, qubitCount, instruction.a, instruction.b);
      break;
  }
}

export function perQubitStates(step: StepState, qubitCount: number): QubitState[] {
  return Array.from({ length: qubitCount }, (_, wire) => {
    const [prob0, prob1] = marginalProbability(step.probabilities, qubitCount, wire);
    return {
      wire,
      prob0: Math.max(0, prob0),
      prob1: Math.min(1, Math.max(0, prob1)),
      bloch: blochVector(step.re, step.im, qubitCount, wire),
      phase: phaseOf(step.re, step.im, qubitCount, wire),
      rho: reducedDensityMatrix(step.re, step.im, qubitCount, wire),
    };
  });
}

export function simulate(circuit: Circuit, options: SimulateOptions = {}): SimulationResult {
  assertValidCircuit(circuit);
  const n = circuit.qubitCount;
  const warnings: string[] = [];
  const { re, im } = initialAmplitudes(n, circuit.initialState);
  const steps: StepState[] = [{
    index: 0,
    column: 0,
    re,
    im,
    probabilities: probabilitiesOf(re, im),
  }];

  const state: State = { re: Float64Array.from(re), im: Float64Array.from(im) };
  circuit.cols.forEach((col, colIndex) => {
    for (const instruction of compileColumn(col, n)) applyInstruction(state, instruction, n);
    steps.push({
      index: colIndex + 1,
      column: colIndex + 1,
      re: Float64Array.from(state.re),
      im: Float64Array.from(state.im),
      probabilities: probabilitiesOf(state.re, state.im),
    });
  });

  const final = steps[steps.length - 1];
  const norm = final.probabilities.reduce((sum, p) => sum + p, 0);
  const normError = Math.abs(norm - 1);
  if (normError > 1e-9) warnings.push(`数值异常：归一化误差 ${normError.toExponential(2)} 超过 1e-9`);

  const perQubit = perQubitStates(final, n);

  const shots = options.shots;
  return {
    steps,
    final,
    probabilities: final.probabilities,
    perQubit,
    counts: options.includeCounts && shots !== undefined
      ? sampleCounts(final.probabilities, shots, options.seed ?? 1, n)
      : undefined,
    diagnostics: { normError, warnings },
  };
}
