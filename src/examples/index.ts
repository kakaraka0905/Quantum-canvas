import type { Circuit } from '../core/circuit';
import { buildCircuit } from './builder';

export type WatchKind = 'probability' | 'bloch' | 'phase' | 'amplitude' | 'counts';
export type ExampleGroup = '基础' | '纠缠' | '算法' | '协议';
export type Difficulty = '入门' | '进阶' | '挑战';

export interface LessonStep {
  atColumn: number;
  title: string;
  text: string;
  watch: WatchKind[];
}

export interface Example {
  id: string;
  title: string;
  group: ExampleGroup;
  difficulty: Difficulty;
  description: string;
  circuit: Circuit;
  lesson: LessonStep[];
}

export const EXAMPLES: Example[] = [
  {
    id: 'superposition',
    title: '单比特叠加 (H)',
    group: '基础',
    difficulty: '入门',
    description: '一颗硬币同时朝上与朝下：H 门把 |0⟩ 变成等幅叠加。',
    circuit: buildCircuit('单比特叠加', 1, ['H0', 'D:Chance:0']),
    lesson: [
      { atColumn: 0, title: '初态 |0⟩', text: 'q0 确定性处于 |0⟩，布洛赫向量指向 +Z。理想模拟，无噪声。', watch: ['probability', 'bloch'] },
      { atColumn: 1, title: 'H 门：叠加', text: 'H 把 |0⟩ 映到 (|0⟩+|1⟩)/√2。两个计算基态各 50%，布洛赫向量转到 +X。', watch: ['probability', 'bloch', 'amplitude'] },
    ],
  },
  {
    id: 'interference',
    title: '相位与干涉 (H–P–H)',
    group: '基础',
    difficulty: '进阶',
    description: '看不见的相位，经过第二个 H 变成看得见的概率差。',
    circuit: buildCircuit('相位与干涉', 1, ['H0', 'P0:pi/3', 'H0', 'D:Chance:0']),
    lesson: [
      { atColumn: 1, title: '先造叠加', text: '第一个 H 产生等幅叠加，此时相位盘指针指向 0°。', watch: ['probability', 'phase'] },
      { atColumn: 2, title: 'P(π/3) 写入相位', text: '相位门不改变测量概率（仍各 50%），但相对相位变为 π/3，指针开始转动。', watch: ['phase', 'bloch'] },
      { atColumn: 3, title: '第二个 H 读出干涉', text: 'P(|1⟩) = sin²(φ/2) = sin²(π/6) = 25%。相位被翻译成概率。', watch: ['probability', 'amplitude'] },
    ],
  },
  {
    id: 'gates',
    title: 'X / Z / S / T 门对照',
    group: '基础',
    difficulty: '入门',
    description: '逐个观察比特翻转、相位翻转与 90°/45° 相位旋转。',
    circuit: buildCircuit('单比特门对照', 1, ['X0', 'D:Chance:0', 'Z0', 'D:Phase:0', 'H0', 'S0', 'D:Phase:0', 'T0']),
    lesson: [
      { atColumn: 1, title: 'X：比特翻转', text: '|0⟩ → |1⟩，概率柱整体跳到 |1⟩。', watch: ['probability'] },
      { atColumn: 3, title: 'Z / S：相位翻转', text: 'Z 加 π 相位，S 再加 π/2；概率不变，指针转动。', watch: ['phase', 'bloch'] },
      { atColumn: 7, title: 'T：45° 相位', text: 'T 门累加 π/4，叠加态在布洛赫球赤道上继续旋转。', watch: ['phase', 'bloch'] },
    ],
  },
  {
    id: 'rotations',
    title: '旋转门参数扫描 (RX/RY/RZ)',
    group: '基础',
    difficulty: '进阶',
    description: '拖动角度滑块，看态向量沿不同轴连续旋转。',
    circuit: buildCircuit('旋转门扫描', 1, ['RY0:pi/4', 'D:Bloch:0', 'RZ0:pi/2', 'D:Bloch:0', 'RX0:pi/3', 'D:Phase:0']),
    lesson: [
      { atColumn: 1, title: 'RY(π/4)', text: '绕 Y 轴转 45°，态向量离开 Z 轴，P(|1⟩)≈14.6%。', watch: ['bloch', 'probability'] },
      { atColumn: 3, title: 'RZ(π/2)', text: '绕 Z 轴转 90°，概率不变，相位盘指针旋转。', watch: ['phase', 'bloch'] },
      { atColumn: 5, title: 'RX(π/3)', text: '再绕 X 轴转 60°，试着修改参数观察轨迹。', watch: ['bloch', 'amplitude'] },
    ],
  },
  {
    id: 'bell',
    title: 'Bell 态 (H + CNOT)',
    group: '纠缠',
    difficulty: '入门',
    description: '两颗硬币永远同面——量子纠缠的最小线路。',
    circuit: buildCircuit('Bell 态', 2, ['H0', 'CX0>1', 'D:Chance:0', 'D:Bloch:1']),
    lesson: [
      { atColumn: 0, title: '初态 |00⟩', text: '两个比特都在 |0⟩，结果确定。', watch: ['probability'] },
      { atColumn: 1, title: 'H：q0 叠加', text: '系统变成 (|00⟩+|10⟩)/√2，q0 的布洛赫向量指向 +X。', watch: ['probability', 'bloch'] },
      { atColumn: 2, title: 'CNOT：纠缠', text: '(|00⟩+|11⟩)/√2。只看任一比特都是完全混合态：|r|≈0，界面标注“已纠缠”。', watch: ['probability', 'bloch', 'amplitude'] },
      { atColumn: 3, title: '采样对照', text: '调大 shots，有限次测量直方图会逼近 50/50 的理论值。', watch: ['counts'] },
    ],
  },
  {
    id: 'ghz',
    title: 'GHZ 态',
    group: '纠缠',
    difficulty: '进阶',
    description: '三个比特的纠缠：只有 |000⟩ 与 |111⟩。',
    circuit: buildCircuit('GHZ 态', 3, ['H0', 'CX0>1', 'CX1>2', 'D:Chance:0']),
    lesson: [
      { atColumn: 1, title: '从 Bell 开始', text: '先让 q0 与 q1 纠缠成 Bell 对。', watch: ['probability'] },
      { atColumn: 3, title: '传播纠缠', text: '第二个 CNOT 把纠缠传到 q2：(|000⟩+|111⟩)/√2，两端各 50%。', watch: ['probability', 'amplitude'] },
    ],
  },
  {
    id: 'kickback',
    title: '相位回踢',
    group: '纠缠',
    difficulty: '进阶',
    description: '受控门把目标比特的相位“踢回”控制比特。',
    circuit: buildCircuit('相位回踢', 2, ['X1', 'H0', 'CZ0>1', 'D:Phase:0']),
    lesson: [
      { atColumn: 1, title: '目标先置 |1⟩', text: 'q1 = |1⟩，q0 经过 H 后为等幅叠加。', watch: ['probability'] },
      { atColumn: 2, title: 'CZ 回踢 π', text: 'q1 为 |1⟩ 时 CZ 给 q0 附加 π 相位：q0 变为 (|0⟩−|1⟩)/√2，指针转半圈。', watch: ['phase', 'bloch'] },
    ],
  },
  {
    id: 'swap',
    title: 'SWAP 分解 (3×CNOT)',
    group: '纠缠',
    difficulty: '进阶',
    description: '用三次 CNOT 交换两个比特的状态。',
    circuit: buildCircuit('SWAP 分解', 2, ['X0', 'CX0>1', 'CX1>0', 'CX0>1', 'D:Chance:0']),
    lesson: [
      { atColumn: 1, title: '初态 |10⟩', text: 'q0 为 |1⟩，q1 为 |0⟩。', watch: ['probability'] },
      { atColumn: 4, title: '交换完成', text: '三次 CNOT 等价于 SWAP，末态 |01⟩。', watch: ['probability', 'amplitude'] },
    ],
  },
  {
    id: 'dense',
    title: '超密编码',
    group: '协议',
    difficulty: '挑战',
    description: '共享一对纠缠比特，发送 1 个量子比特传 2 个经典比特。',
    circuit: buildCircuit('超密编码', 2, ['H0', 'CX0>1', 'X0', 'Z0', 'CX0>1', 'H0', 'D:Chance:0']),
    lesson: [
      { atColumn: 2, title: '共享 Bell 对', text: 'H + CNOT 制备纠缠资源，此时任一方单独看都是随机的。', watch: ['probability', 'bloch'] },
      { atColumn: 4, title: 'Alice 编码', text: '对 q0 施加 X 与 Z，相当于在 Bell 基中写入两位经典信息。', watch: ['amplitude'] },
      { atColumn: 6, title: 'Bob 解码', text: '逆 CNOT 与 H 把信息集中到 q0。理想模拟无噪声。', watch: ['probability'] },
    ],
  },
  {
    id: 'teleport',
    title: '量子隐形传态',
    group: '协议',
    difficulty: '挑战',
    description: '贝尔测量 + 经典反馈的幺正部分（本期不模拟中途坍缩）。',
    circuit: buildCircuit('量子隐形传态', 3, ['H1', 'CX1>2', 'CX0>1', 'H0', 'D:Chance:0']),
    lesson: [
      { atColumn: 2, title: '建立信道', text: 'q1/q2 先做成 Bell 对；q0 是待传态。', watch: ['probability'] },
      { atColumn: 4, title: '幺正部分', text: 'CNOT + H 完成贝尔基变换。本期为理想态向量，不做中途测量坍缩；经典反馈在阶段 6。', watch: ['amplitude', 'probability'] },
    ],
  },
  {
    id: 'chsh',
    title: 'CHSH 不等式',
    group: '协议',
    difficulty: '挑战',
    description: '在纠缠态上换测量基，观察量子关联如何突破经典上限。',
    circuit: buildCircuit('CHSH 不等式', 2, ['H0', 'CX0>1', 'RY0:pi/4', 'RY1:-pi/4', 'D:Chance:0']),
    lesson: [
      { atColumn: 2, title: '共享 Bell 对', text: '相关性最强的资源态。', watch: ['probability', 'bloch'] },
      { atColumn: 4, title: '换基测量', text: '两侧分别绕 Y 轴转 ±π/4，再统计关联。理想模拟中采样结果可复现。', watch: ['counts', 'probability'] },
    ],
  },
  {
    id: 'grover',
    title: '2-qubit Grover',
    group: '算法',
    difficulty: '进阶',
    description: '一次迭代就把目标态 |11⟩ 的振幅放大到 1。',
    circuit: buildCircuit('Grover 搜索', 2, ['H0 H1', 'CZ0>1', 'H0 H1', 'X0 X1', 'CZ0>1', 'X0 X1', 'H0 H1', 'D:Chance:0']),
    lesson: [
      { atColumn: 1, title: '均匀叠加', text: 'H⊗H 让四个答案等概率。', watch: ['probability'] },
      { atColumn: 2, title: 'Oracle：标记 |11⟩', text: 'CZ 给目标态加负号，概率不变但相位翻转。', watch: ['phase', 'amplitude'] },
      { atColumn: 7, title: '扩散：放大目标', text: '关于均值反转后，|11⟩ 的概率接近 1。', watch: ['probability', 'counts'] },
    ],
  },
  {
    id: 'qft',
    title: '3-qubit QFT',
    group: '算法',
    difficulty: '挑战',
    description: '用 H 与受控相位近似量子傅里叶变换的频域视角。',
    circuit: buildCircuit('3-qubit QFT', 3, ['H2', 'CZ1>2', 'H1', 'CZ0>2', 'CZ0>1', 'H0', 'D:Phase:0']),
    lesson: [
      { atColumn: 1, title: '最低位先 H', text: 'q2 进入叠加，作为后续受控相位的参考。', watch: ['probability'] },
      { atColumn: 4, title: '受控相位编码', text: 'CZ 相当于 π 的受控相位；完整 QFT 还需更小的相位角。', watch: ['phase'] },
      { atColumn: 6, title: '频域读出', text: '末态各基态带有不同相位，可在相位盘与振幅表中对照。', watch: ['amplitude', 'phase'] },
    ],
  },
];

export const DEFAULT_EXAMPLE = EXAMPLES.find((e) => e.id === 'bell') ?? EXAMPLES[0];

export function findExample(id: string): Example | undefined {
  return EXAMPLES.find((example) => example.id === id);
}

export function exampleGroups(): ExampleGroup[] {
  return ['基础', '纠缠', '算法', '协议'];
}
