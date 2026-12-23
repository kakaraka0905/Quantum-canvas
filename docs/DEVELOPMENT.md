# Quantum Canvas（量子演算台）· 开发文档

> v0.2（阶段计划版）
> 一个**教学演示用的浏览器量子计算平台**，从"跑通最基本的线路"开始。
> 本文档回答的核心问题：**开发分成哪几个阶段、每个阶段具体做什么、做完能演示什么、怎么算做完**。
> 技术选型、数据模型、模拟语义、视觉 Token、目录结构等细节契约见 `docs/TECH_DESIGN.md`，本文只保留引用。

---

## 1. 怎么读这份文档

每个阶段用同一套字段描述，避免"一句话里程碑"式的空话：

| 字段 | 含义 |
| --- | --- |
| **阶段目标** | 一句话说清这个阶段解决什么问题 |
| **为什么在这个位置** | 依赖前一阶段的什么能力，为什么不能提前或推后 |
| **具体做什么** | 按模块编号列出任务、涉及文件、关键逻辑与界面元素（本文主体） |
| **交付物** | 阶段结束能拿出来的、可运行 / 可演示的东西 |
| **验收标准（DoD）** | 可勾选的客观检查项，含测试与界面行为 |
| **课堂演示脚本** | 站在使用者角度，30 秒~几分钟走一遍这个阶段新增的演示能力 |
| **本阶段边界** | 明确"还不做什么"，防止范围蔓延 |

能力递进：

```
阶段 0          阶段 1          阶段 2            阶段 3            阶段 4           阶段 5
空壳能打开  →  引擎跑通 Bell  →  拖门实时出结果  →  看懂态的演化  →  能讲一堂课  →  能分享与发布
 (有界面)      (无界面也可验)     (最小可用闭环)     (教学可视化)     (示例与讲解)    (工程化交付)
```

### 阶段总览

| 阶段 | 名称 | 核心问题 | 主要交付 | 新增课堂能力 |
| --- | --- | --- | --- | --- |
| 0 | 工程与设计基座 | 项目怎么跑起来、长什么样 | 脚手架 + 设计 Token + 三栏空壳 | 打开页面看到界面骨架 |
| 1 | 模拟器核心 | 一条线路怎么算对 | 纯 TS 态向量引擎 + 数值测试 | 无需界面即可验证 Bell 态 50/50 |
| 2 | 最小编辑闭环 | 怎么让"改线路 → 出结果"实时发生 | 拖拽编辑器 + 实时概率 / 振幅 | 课堂上现场拖门改线路 |
| 3 | 教学可视化 | 怎么讲清态一步步怎么变 | 逐列回放、相位盘、布洛赫球、内联显示、代码视图 | 逐步讲解叠加 / 相位 / 纠缠 / 测量 |
| 4 | 示例课程与讲解 | 怎么直接拿去上课 | 示例库 + 讲解卡 + 引导教程 + 课程路线 | 一键载入经典线路并跟着讲解走 |
| 5 | 分享、导出与交付 | 怎么把课堂带走并稳定交付 | 分享链接 / JSON / QASM / 部署流水线 | 发链接给学生、投屏与离线使用 |
| 6（可选） | 扩展与真机预留 | 后续往哪走 | 噪声、中途测量、Backend 占位等 | 非 MVP，见第 9 节 |

依赖是**严格串行**的：0 → 1 → 2 → 3 → 4 → 5。理由：编辑器（2）必须建立在已验证正确的引擎（1）之上，否则界面上的错误数值会被误当成模拟器 bug；可视化（3）需要 `simulate()` 的逐列快照；课程（4）需要可视化组件齐备；分享与部署（5）需要稳定的线路模型与 UI。

---

## 2. 阶段 0 · 工程与设计基座

**阶段目标**：搭出可运行的前端工程与统一视觉规范，得到一个能打开的漂亮空壳。

**为什么在这个位置**：所有后续代码都需要构建链、类型约束与样式变量；先定死设计 Token，后面每个组件直接取用，不再零散调色。

### 具体做什么

- **0.1 工程脚手架**：初始化 Vite 6 + React 18 + TypeScript 5.6（strict）+ Tailwind CSS v4（`@tailwindcss/vite`）+ Vitest；建立 `package.json`、`tsconfig*.json`、`vite.config.ts`、`index.html`、`src/main.tsx`、`src/App.tsx`。写入 `dev / build / preview / test / lint` 脚本，Node.js 20+。
- **0.2 依赖清单**：`zustand`、`lucide-react`、`framer-motion`、`lz-string`、`prismjs`；测试用 `@testing-library/react`。不引入 Plotly / three.js / WebGL（详见 `TECH_DESIGN.md` 第 2 节）。
- **0.3 设计 Token（`src/styles/tokens.css`）**：深色主题全套 CSS 变量——背景 `#070B18`、面板 `#0F1629`、主色 `#7C6CFF`、门类别色（单比特紫 / 相位琥珀 / 旋转粉 / 受控青 / 显示工具蓝）、概率渐变、文本层级、1px 边线、圆角、阴影、4px 间距基准；同时写好亮色主题的变量覆盖组。
- **0.4 全局样式（`src/styles/global.css`）**：字体栈（Inter + Noto Sans SC + JetBrains Mono）、画布极淡网格底纹、滚动条、focus ring、动效时长（`120/180/240ms`）、`prefers-reduced-motion` 降级、ket 符号排版。
- **0.5 应用骨架（`src/components/layout/`）**：`AppShell` 三栏布局（左 248px / 中 flex / 右 360px）、`TopBar`（56px 磨砂玻璃，占位按钮：示例库、比特数、撤销/重做、播放、主题、分享、导出）、`LeftPanel`、`RightPanel`；画布区放静态网格示意，右栏放空态卡片。
- **0.6 通用 UI 组件（`src/components/ui/`）**：`Button`、`IconButton`、`Tooltip`、`Segmented`、`Slider`、`Dialog`、`Toast` 的基础样式与深浅主题适配。
- **0.7 目录与规范落地**：按 `TECH_DESIGN.md` 第 6 节建立 `core / store / hooks / examples / components / types` 空目录与占位文件，配置 lint 规则（禁 `any`、禁组件内手写复数运算）。
- **0.8 冒烟检查**：`npm run dev` 打开 `http://localhost:5173`，三栏布局无错位；`npm run build` 产出 `dist/`；切一次亮色主题变量确认生效。

### 交付物

可运行的前端空壳 + 一套完整设计 Token + 通用 UI 组件 + 开发 / 构建 / 测试命令。

### 验收标准（DoD）

- [x] `npm install && npm run dev` 可打开页面，`npm run build` 通过，无 TS 报错。
- [x] 三栏骨架在 1440px 与 1280px 下无溢出；切亮色主题后所有面板颜色来自变量。
- [x] `npm test -- --passWithNoTests` 与 `npm run lint` 通过。

### 课堂演示脚本

打开页面 → 展示三栏布局与深色视觉（此时还没有门，只能看到量子线与空态引导）。

### 本阶段边界

不写模拟器、不写拖放、不实现任何门；界面元素仅为占位。

---

## 3. 阶段 1 · 模拟器核心：让最基本的线路真正跑起来

**阶段目标**：脱离界面，用纯 TypeScript 把 `H + CNOT` 的 Bell 线路算对，并用测试把数值正确性钉死。

**为什么在这个位置**：用户要求"从跑点最基本的线路开始"。先把计算引擎与数值测试做扎实，再往上叠界面；`core` 保持零 React / 零 DOM，后续可无缝放入 Web Worker。

### 具体做什么

- **1.1 复数与门矩阵（`core/complex.ts`、`core/matrices.ts`）**：`Complex {re, im}`、`Matrix2`；常量化 `I/H/X/Y/Z/S/SDG/T/TDG`，解析式实现 `RX/RY/RZ/P(θ)`（如 `RX(θ)=cos(θ/2)I − i sin(θ/2)X`）；`gateMatrix(op, param)`。
- **1.2 线路模型与校验（`core/circuit.ts`、`core/validate.ts`）**：定义 `GateOp`、`DisplayKind`、`GateCell`、`DisplayCell`、`Circuit { version, name, qubitCount, cols }`；同列跨线格子用 `gateId` 分组；实现 `validateCircuit()` 的全部不变式（列长、下标一致、控制 / 目标组合、参数有限、`qubitCount ≤ 10`、`cols ≤ 100`），给出可读错误信息。
- **1.3 列编译（`core/gates.ts`）**：`compileColumn(cells, qubitCount) → Instruction[]`，把 `gateId` 分组转成单比特门 / 受控门 / SWAP / CCX 指令。
- **1.4 态向量演化（`core/simulator.ts`）**：两条 `Float64Array`（`re`/`im`），长度 `2^n`，大端计算基索引（`q0` 对应最高位）；单比特门按 `stride = 2^(n-1-t)` 配对做 2×2 乘法；受控门按控制位掩码作用，`SWAP` 交换配对振幅；从 `initialState` 出发逐列演化，归一化容差 `1e-9`。
- **1.5 逐列快照（`simulate()`）**：返回 `SimulationResult { steps: StepState[], final, probabilities, perQubit, counts?, diagnostics }`，`steps[0]` 为初态，`steps[c]` 为执行完第 `c-1` 列后的态；这份快照是阶段 3 一切可视化的唯一数据源。
- **1.6 可观测量（`core/observables.ts`）**：`probabilitiesOf`、`marginalProbability`、`reducedDensityMatrix`、`blochVector`（含纯度）、`phaseOf`（相位 → 色环角度）。
- **1.7 采样（`core/sampling.ts`）**：mulberry32 seeded PRNG + 逆 CDF 采样，`shots` 默认 1024 生成 `counts`；态向量不坍缩。
- **1.8 数值测试（`core/__tests__/*.test.ts`）**：按 `TECH_DESIGN.md` 第 8.1 节清单落地——`H|0⟩/H|1⟩`、各单比特矩阵与 `U†U=I`、旋转门解析式、门作用于 `q1/q2` 的位序、CNOT/CZ/SWAP/CCX 的 8 个基态、Bell/GHZ/`H⊗H` 精确振幅、`H–P(φ)–H` 干涉公式 `sin²(φ/2)`、纠缠后 `ρ=I/2` 与 `|r|≈0`、全局相位不变、固定 seed 采样频率 `±3σ`、`validateCircuit` 拒绝非法输入、至少 3 条线路与解析 / Qiskit 期望值固化为快照。
- **1.9 明确模拟语义**：本期为理想态向量、无噪声；`MEASURE` 只是末端标记 / 内联显示，统计来自末态概率与 `shots` 采样；中途坍缩、条件门推到阶段 6。

### 交付物

零依赖、可被 Vitest 直接调用的 `src/core/` 引擎 + 完整数值测试套件；一条测试 / 脚本能打印 Bell 线路的 `|00⟩ 0.5 / |11⟩ 0.5`。

### 验收标准（DoD）

- [x] `npm test` 全绿，数值误差 < `1e-12`，`normError < 1e-9`。
- [x] Bell 线路 `H(q0) → CNOT(q0,q1)` 输出 `(|00⟩+|11⟩)/√2`。
- [x] `core/` 中不出现 React / DOM / 第三方依赖 import。
- [x] 非法线路（控制与门重叠、越界、非有限参数）被明确拒绝。

### 课堂演示脚本

无界面演示：运行 `npm test -- src/core/__tests__/simulator.test.ts`，展示 Bell 态测试输出 `P(|00⟩)=0.500, P(|11⟩)=0.500`，说明"引擎已经能跑通最基本的线路"。

### 本阶段边界

不做任何 UI 渲染；不做拖拽；不做分享 / QASM 导出（留到阶段 5）。

---

## 4. 阶段 2 · 最小编辑闭环：拖门，结果立刻变

**阶段目标**：实现"改线路 → 自动重算 → 结果刷新"的最小可用产品，完成用户要求的最基本闭环。

**为什么在这个位置**：引擎已可靠，界面骨架已在；此阶段把两者接通，得到第一个真正可用版本。所有数字错误都能确定是 UI 数据绑定问题，排查成本低。

### 具体做什么

- **2.1 状态管理（`store/useCircuitStore.ts`、`store/useUIStore.ts`）**：zustand 持有 `circuit`、undo/redo 快照历史（上限 50）、`selection`、`stepCursor`、`shots`、`theme`；动作 `placeGate / moveGate / removeGateGroup / setQubitCount / setParam / insertDisplay / undo / redo / setCursor`。
- **2.2 线路画布（`components/circuit/CircuitCanvas.tsx`、`WireRow.tsx`、`DropCell.tsx`）**：列宽 56px、行高 64px 的严格网格，1.5px 量子线、左侧 `q0 |0⟩` 标签、横向滚动、末尾预留空列；每个格子是可放置目标。
- **2.3 门面板与拖放（`panels/GatePalette.tsx`、`hooks/useDragGate.ts`）**：分组展示单比特门（H/X/Y/Z/S/T/S†/T†/RX/RY/RZ/P）、多比特门（CNOT/CZ/SWAP/CCX）、显示工具占位；原生 HTML5 Drag & Drop + 指针事件兜底；拖拽半透明虚影、落点紫色虚线高亮、非法落点红色禁用态与原因 Tooltip。
- **2.4 等价操作路径**：选中格子后点击门面板也可放置（触屏 / 无障碍）；`Delete` 删除、拖出画布删除、右键菜单；`Cmd/Ctrl+Z`、`Cmd/Ctrl+Shift+Z`；方向键在格子间移动焦点、`Enter` 打开门菜单。
- **2.5 受控门成组（`GateChip.tsx`、`ControlLink.tsx`）**：同一 `gateId` 的控制点 `●` 与同列目标之间画垂直连线；成组高亮、成组拖动、成组删除；渲染前跑 `validateCircuit`。
- **2.6 参数门（`panels/ParamEditor.tsx`）**：点击 RX/RY/RZ/P 弹出小面板，滑块 + 角度 / π 分数双显，实时更新 `param` 并触发重算。
- **2.7 顶栏实用功能**：比特数 `− / +`（1–10，缩小时提示将丢弃越界门）、清空线路、Undo/Redo 按钮、当前线路名。
- **2.8 结果接入（`visuals/ProbabilityChart.tsx`、`visuals/AmplitudeTable.tsx`）**：`useMemo(() => simulate(circuit), [circuit])`；概率直方图显示计算基态标签、渐变柱体、3–4 位有效数字，>16 个基态折叠 "Top 8 + 其他"；振幅表列出每个基态的复数、模长、相位色环。拖拽中的临时落点不写入 store，只做视觉高亮；`useDeferredValue` 让重算在空闲时更新。
- **2.9 交互测试（RTL）**：放置门 → 直方图更新；受控门整组删除；Undo/Redo；比特数变化后线路仍合法；非法落点被拒绝并给出提示。
- **2.10 空态与反馈**：清空线路后的引导插画 + "载入 Bell 示例"占位按钮（真正载入能力在阶段 4）、Toast 组件接线。

### 交付物

第一个可用版本：能拖门、能改参数、能撤销、能实时看到概率与振幅的前端页面。

### 验收标准（DoD）

- [x] 拖 `H` 到 `q0`、拖 `CNOT` 到 `q0/q1`，**不点运行**直方图立即变为 `|00⟩ 50% / |11⟩ 50%`。
- [x] 移动 / 覆盖 / 删除门、参数滑块、比特数增减后结果始终与 `simulate()` 一致。
- [x] 受控门的控制点、目标、连线始终成组且合法；撤销 / 重做可完整恢复。
- [x] 交互测试通过，`npm run lint && npm run build` 通过。

### 课堂演示脚本

打开页面 → 从左侧拖 `H` 到 `q0` → 直方图变成 `|00⟩/|10⟩` 各半 → 再拖 `CNOT`（控制 q0、目标 q1）→ 直方图变成 `|00⟩/|11⟩` 各半 → 按 `Cmd+Z` 撤销看结果回退。这 1 分钟就是"跑通最基本的线路"。

### 本阶段边界

还没有逐列回放、布洛赫球、相位盘、示例代码视图、分享；结果面板只有概率与振幅两种视图。

---

## 5. 阶段 3 · 教学可视化：看懂态是怎么一步步变的

**阶段目标**：把 `steps[]` 快照变成可讲解的视觉语言，让教师能"指着屏幕讲量子态演化"。

**为什么在这个位置**：编辑器已能实时产生正确结果；此时加入回放与态可视化，才从"计算器"变成"教学演示平台"（也是参考 Quirk 内联显示、IBM 相位盘 / q-sphere、qml-playground play/step/replay 的融合点）。

### 具体做什么

- **3.1 时间轴与回放（`hooks/usePlayback.ts`、`visuals/Timeline.tsx`、`circuit/ColumnCursor.tsx`）**：拖动游标、`←/→` 单步、`Space` 播放 / 暂停、`1× / 2× / 4×` 速度、`◀ ▶ ▶▶` 按钮；半透明竖条游标 + 顶部三角，运行时紫色流光沿已执行列推进；所有结果面板统一读取 `steps[stepCursor]`。
- **3.2 相位盘（`visuals/PhaseDisc.tsx`）**：IBM 风格圆盘点缀在每条量子线末端，圆环填充表示 `P(|1⟩)`、内部指针表示相位（色环 hue 映射），悬停给精确值；随游标逐列变化。
- **3.3 布洛赫球（`visuals/BlochSphere.tsx`）**：纯 SVG 绘制球体 / 赤道 / 经纬虚线 / XYZ 轴 / 态向量箭头，支持拖拽旋转视角；混态时显示缩短向量并标注 `|r| < 1（已纠缠）`，这是讲解纠缠的关键教学点；可切换查看任一 qubit。
- **3.4 内联显示工具（`circuit/DisplayChip.tsx`）**：Quirk 风格在列间插入 `Chance / Bloch / Amps / Phase / Density`，工具读取所在列之后的 `StepState` 并就地渲染；支持 `wireSpan` 跨线显示；拖入 / 拖出与门共用放置逻辑。
- **3.5 测量统计对照（`visuals/ProbabilityChart.tsx` 扩展）**：`shots` 采样直方图与理论概率并列 / 叠加显示，可调 `shots`、固定 seed 重采样；文案说明"理想态向量 vs 有限次测量"，讲清测量概念；本期不做中途坍缩。
- **3.6 代码视图（`visuals/CodeView.tsx`、`core/qasm.ts` 的只读部分）**：Tab 切换 OpenQASM 3 与 Qiskit Python 代码，随线路实时生成，prismjs 高亮、一键复制；本期只读，不做双向编辑；显示工具被忽略处给出注释。
- **3.7 视觉打磨**：门落下 spring 动效、面板切换、讲解卡容器、Toast / 错误边界；亮色主题全组件适配；1024–1440px 右栏抽屉、<1024px 演示只读模式；`aria-label`、焦点环、`prefers-reduced-motion` 收尾。
- **3.8 性能保护**：`n > 8` 时快照降采样保存、大线路防抖；实测 `n=10` 卡顿时，将 `simulate` 移入 Web Worker（`core` 零 DOM 已预留）；`ErrorBoundary` 包住可视化面板，单图出错不拖垮编辑器。

### 交付物

完整的教学可视化层：逐列回放 + 相位盘 + 布洛赫球 + 内联显示 + 测量采样对照 + 代码视图 + 明暗主题与响应式。

### 验收标准（DoD）

- [x] 从初态到末态逐列回放，每一步的概率、相位盘、布洛赫向量、内联显示数值与 `steps[c]` 严格一致。
- [x] Bell 线路第二步后 `q0` 布洛赫向量 `|r| ≈ 0` 且界面明确标出"已纠缠"。
- [x] `shots` 直方图在固定 seed 下可复现，随 `shots` 增大逼近理论概率。
- [x] 生成的 OpenQASM 3 / Qiskit 代码与线路门序列一一对应。
- [x] 深浅主题、1280px 布局、键盘单步回放、`prefers-reduced-motion` 均正常。

### 课堂演示脚本

载入一条 Bell 线路 → 用 `→` 单步：第 0 步 `|00⟩`、第 1 步 `H` 后叠加（布洛赫球指向 +X，相位盘各半）、第 2 步 `CNOT` 后纠缠（布洛赫球向量缩短并标注已纠缠，概率 50/50）→ 调 `shots` 看采样直方图如何逼近理论值 → 切到 OpenQASM 视图展示代码。

### 本阶段边界

不做示例课程 / 讲解卡、分享导出、部署；代码视图只读。

---

## 6. 阶段 4 · 示例课程与讲解：能直接拿去上课

**阶段目标**：把经典教学线路做成一键载入的示例库，配逐步讲解卡与课程路线，让平台具备"开箱即讲"的能力。

**为什么在这个位置**：可视化组件齐备后，示例才能既有线路又有讲解；同时这一步把阶段 2 的空态引导按钮真正接通。

### 具体做什么

- **4.1 示例数据模型（`examples/index.ts`）**：`Example { id, title, group, circuit, lesson: LessonStep[] }`，`LessonStep { atColumn, title, text, watch: ('probability'|'bloch'|'phase'|'amplitude'|'counts')[] }`；分组 `基础 / 纠缠 / 算法 / 协议`。
- **4.2 编写示例清单（每个含线路、观察点、讲解文案）**：
  - 基础：`单比特叠加 (H)`、`相位与干涉 (H–P–H)`、`X/Z/S/T 门对照`、`旋转门参数扫描 (RX/RY/RZ)`；
  - 纠缠：`Bell 态 (H+CX)`、`GHZ 态`、`相位回踢`、`SWAP 分解 (3×CNOT)`；
  - 协议：`超密编码`、`量子隐形传态`、`CHSH 不等式`；
  - 算法：`2-qubit Grover`、`3-qubit QFT`。
- **4.3 示例库 UI（`panels/ExampleLibrary.tsx`）**：顶栏下拉 / 左侧抽屉，分组卡片（含线路缩略示意与难度标签），一键载入并重置游标、自动保存当前线路防止误覆盖。
- **4.4 讲解卡（`panels/LessonCard.tsx`）**：右栏顶部卡片展示标题、一句话目标、当前步骤讲解与"观察点"清单；随 `stepCursor` 自动切换段落，并对观察点对应的可视化组件做高亮提示。
- **4.5 首访引导与空态**：首次进入的默认 Bell 示例 + 3 步引导气泡（拖门 → 看结果 → 单步回放）；清空线路后的空态引导按钮接通示例库。
- **4.6 课程路线文档化**：在 `docs/` 附一份 45 分钟课堂顺序建议（叠加 → 相位 → Bell 纠缠 → 测量 → 协议示例），写进 README 或示例库说明区，供教师直接照着讲。
- **4.7 一致性测试**：每个示例跑 `validateCircuit` + `simulate`，断言关键概率 / 布洛赫值与预期（如 Bell 50/50、GHZ 两端各 0.5、Grover 目标态接近 1），并校验 `LessonStep.atColumn` 不越界。
- **4.8 教学文案校对**：统一 ket 符号、角度与 π 分数写法，避免"概率 = 振幅"等常见误导；明确标注"理想模拟、无噪声"。

### 交付物

≥ 10 个可一键载入的经典示例 + 逐步讲解卡 + 首访引导 + 课程路线 + 示例一致性测试。

### 验收标准（DoD）

- [x] 每个示例载入后线路合法、结果正确、讲解卡与回放步骤对应，无文案与数值冲突。
- [x] 打开页面默认呈现 Bell 示例与 50/50 结果，3 秒内可开始讲解。
- [x] 示例一致性测试全绿；按课程路线可连续讲完一节课不中断。

### 课堂演示脚本

顶栏"示例库"选 `量子隐形传态` → 讲解卡给出目标与观察点 → 用播放键自动逐列推进，卡片同步换段落、右栏高亮对应图表 → 中途暂停，手动调 `shots` 或拖游标回答学生提问。

### 本阶段边界

不做分享、导入导出、部署；也不加入噪声 / 真机后端（阶段 6）。

---

## 7. 阶段 5 · 分享、导出与交付：把课堂带走

**阶段目标**：完成持久化 / 交换能力与工程化交付，让平台可发给学生、可投屏、可稳定发布。

**为什么在这个位置**：线路模型、UI 与示例都稳定后才冻结序列化格式；此阶段也统一处理性能、无障碍、CI 与部署，作为 MVP 收口。

### 具体做什么

- **5.1 分享链接（`core/share.ts`）**：`lz-string` 压缩 `toCircuitJSON` → `#c=...`；`fromShareHash` 解码 + `validateCircuit`；设置长度上限，超长降级为"复制 JSON"并提示；打开链接时恢复线路名、比特数、初始态与游标位置。
- **5.2 JSON 导入导出（`core/circuit.ts` 序列化）**：`toCircuitJSON / fromCircuitJSON`，文件下载与粘贴导入，非法 JSON 给出明确错误与恢复建议。
- **5.3 代码导出（`core/qasm.ts`）**：`toOpenQASM3` / `toQiskitPython`，角度用 `pi/2` 等可读形式，显示工具忽略并注释；补 round-trip 与导出内容测试；与阶段 3 的只读 `CodeView` 共用同一份生成逻辑。
- **5.4 本地自动保存**：`localStorage` 保存最近线路与主题 / `shots` 偏好；恢复优先级：分享链接 > 本地保存 > 默认 Bell 示例；刷新不丢失编辑成果。
- **5.5 主题 / 响应式 / 无障碍收尾**：主题持久化；1024–1440px 右栏抽屉、<1024px 演示只读模式；键盘可达全部主要操作、`aria-label`、色彩不是唯一信息通道；`prefers-reduced-motion`。
- **5.6 性能与稳定性**：跑一次 `n=10, cols=100` 剖析，确认页面不卡顿；必要时启用 Web Worker；`ErrorBoundary` 覆盖所有可视化；`normError` 超阈值时显示"数值异常"而非静默出错。
- **5.7 工程化交付**：`.github/workflows/pages.yml`（push `main` → test → build → 部署 GitHub Pages）；README（定位、运行命令、操作说明、教学用法、参考来源）；录课 / 投屏用演示脚本；按需处理 `file://` 直接打开 `dist/index.html` 的资源内联。
- **5.8 全量回归**：按 `TECH_DESIGN.md` 第 8.3 节 MVP 验收清单逐项走查，跑全量 `npm test`、`npm run lint`、`npm run build`、`npm run preview`。

### 交付物

可发布的静态站点（`dist/` / GitHub Pages）+ 完整分享与导出能力 + CI 流水线 + README 与演示脚本 + 全量回归报告。

### 验收标准（DoD）

- [x] 复制分享链接在另一浏览器打开，线路与结果完全一致；JSON / QASM 3 / Qiskit 导出可用且内容正确。
- [x] 刷新页面自动恢复；主题与 `shots` 偏好保留。
- [x] `npm test` 全绿、`lint / build` 通过，静态产物可离线 / 投屏使用。
- [x] MVP 验收清单全部勾选；1440px / 1280px 布局无溢出，键盘可完成主要操作。

### 课堂演示脚本

讲完 Bell 态 → 点"分享"复制链接发给学生 → 学生打开后得到同一条线路 → 学生自行拖门改参数、用导出拿到 OpenQASM 3 代码做课后作业。

### 本阶段边界

MVP 到此结束；真机、噪声、训练等扩展一律不进入本阶段。

---

## 8. 阶段推进规则与横向约定

**每个阶段结束前必须**：`npm test`（先按模块粒度跑改动模块，阶段收口跑全量）、`npm run lint`、`npm run build` 全绿；完成该阶段"课堂演示脚本"的实际走查；更新验收清单勾选状态。

**范围控制**：阶段内的"本阶段边界"是硬约束；新想法记入第 9 节或待确认事项，不回头改已完成阶段的产物，除非是数值正确性 bug。

**技术约定速查**（完整版见 `docs/TECH_DESIGN.md`）：

| 项 | 约定 |
| --- | --- |
| 技术栈 | Vite 6 + React 18 + TS 5.6（strict）+ Tailwind v4 + zustand + Vitest；纯前端静态站点，Node 20+ |
| 线路模型 | 列式 `cols[col][wire]`，跨线格子共享 `gateId`；`qubitCount 1–10`、`cols ≤ 100` |
| 模拟 | 态向量 `Float64Array(re/im)`、大端基态索引、`O(cols·2^n)`；`simulate()` 输出逐列 `steps[]`；理想无噪声，`shots` 采样不坍缩态 |
| 数据流 | store（circuit / history / selection / stepCursor / shots / theme）→ `useMemo(simulate)` → 可视化按 `stepCursor` 取 `steps[]` |
| 目录 | `core`（零依赖纯 TS）/ `store` / `hooks` / `examples` / `components/{layout,circuit,panels,visuals,ui}` / `styles` |
| 视觉 | 深空玻璃深色主题 + 亮色变量覆盖；门类别语义色、相位色环、56×64 网格、36×36 门方块；动效 `120/180/240ms` 且可关闭 |
| 命令 | `npm install` → `npm run dev` (5173) → `npm test` / `npm run lint` / `npm run build` / `npm run preview` |

---

## 9. 阶段 6 · 可选扩展（非 MVP）

仅在前 5 阶段全部验收、且确有教学需求时启动，每项独立评估：

1. **中途测量坍缩与条件门**：`MEASURE` 真正坍缩态向量、经典寄存器反馈、控制符号 `◦`；需要把模拟器从"逐列快照"改为"分支 / 采样轨迹"，改动集中在 `core`，UI 增加经典线。
2. **噪声与误差教学**：去极化 / 振幅阻尼通道、密度矩阵模拟器（注意 `2^n × 2^n` 内存），用于讲"真机为什么和理想结果不同"。
3. **Backend 接口占位**：定义 `Backend { submit(circuit, shots): Promise<Result> }`，本地模拟为一个实现，真机 / Qiskit Runtime 为未来实现；界面加"后端选择"但不接云端账号。
4. **教师投屏模式**：全屏隐藏编辑面板，只留线路 + 回放 + 讲解卡，大字号与遥控翻页。
5. **双语界面 / i18n**：文案抽离，中英切换。
6. **QML 参数化线路视角**：借鉴 qml-playground 的 dial / unit map / Bloch 路径追踪，做第二批教学专题。

---

## 10. 待确认事项

1. 项目名与视觉标识（当前 `Quantum Canvas` 为占位）。
2. 是否需要中英双语界面（阶段 6 项，架构中预留 `i18n` 位）。
3. 是否需要教师投屏模式提前到阶段 5。
4. 是否要求兼容完全离线 `file://` 打开 `dist/index.html`（若是需把字体与资源全部内联，放入阶段 5.7）。

---

> 阶段 0～5 构成 MVP，主线是：**能跑通 → 能改 → 能看懂 → 能讲 → 能带走**。
> 确认阶段划分后，从阶段 0 开始逐阶段推进，每阶段按 DoD 收口再进入下一阶段。
