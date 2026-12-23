# Quantum Canvas（量子演算台）

一个**教学演示用的浏览器量子计算平台**：拖门即算、逐列回放、讲解卡跟随、一键分享与代码导出。纯前端静态站点，无需后端或账号。

## 快速开始

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 全量测试
npm run lint     # ESLint（禁 any）
npm run build    # 产出 dist/
npm run preview  # 预览生产产物
```

要求 Node.js 20+。构建产物使用相对路径（`base: './'`）且无外部字体依赖，可直接托管到任意静态服务器（GitHub Pages / Nginx / `npm run preview`）；如需完全离线 `file://` 打开，可再对 JS/CSS 做内联打包。

## 操作说明

| 操作 | 方式 |
| --- | --- |
| 放置门 | 从左侧拖到画布；或先点选格子，再点击门面板 |
| 受控门 | 拖 / 点 `CX / CZ / CCX / SWAP`，控制点与目标自动成组 |
| 删除 | 双击门、`Delete` / `Backspace`、右键、或拖出画布 |
| 撤销 / 重做 | `Cmd/Ctrl+Z`、`Cmd/Ctrl+Shift+Z`（或 `Ctrl+Y`） |
| 回放 | `←` / `→` 单步、`Space` 播放 / 暂停、底部时间轴拖动与 1×/2×/4× 速度 |
| 改参数 | 选中 `RX / RY / RZ / P` 后在左栏拖动滑块或输入 `pi/2`、`3*pi/4`；或直接将鼠标悬停在旋钮门上滚轮微调 |
| 改初态 / 连线 | 点击左侧 `q0 |0⟩` 标签一键切换初态 `|0⟩ / |1⟩`；选中 `CX / CZ / SWAP / CCX` 后在左栏可跨线改比特或一键翻转控制/目标 |
| 内联显示 | 拖入 `Chance / Bloch / Amps / Phase / Density`，芯片就地渲染实时微缩图，点击查看精确数值 |
| 测量体验 | 右栏可点「测一次」体验单次随机坍缩，也可打开「显示采样」对照 `shots` 与固定 seed 统计 |
| 投屏模式 | 顶栏点击「投屏模式」隐藏编辑区并放大讲解与图表字号，`←` / `→` 单步，`Esc` 退出 |
| 分享 | 顶栏「分享」复制 `#c=...` 链接（HTTP 内网自动降级或弹窗手动复制），恢复线路、初态与游标位置 |
| 导出 / 导入 | 顶栏"导出"：线路 JSON、OpenQASM 3、Qiskit Python；也可导入 JSON |

## 课堂用法（45 分钟建议）

1. **叠加（5 min）**：示例库 → `单比特叠加 (H)`，一步步看 `|0⟩ → (|0⟩+|1⟩)/√2`。
2. **相位与干涉（8 min）**：`相位与干涉 (H–P–H)`，展示 `P(|1⟩)=sin²(φ/2)`；拖参数滑块。
3. **纠缠（10 min）**：`Bell 态 (H + CNOT)`，用 `→` 单步：第 0 步 `|00⟩`，第 1 步布洛赫球指向 +X，第 2 步 `|r|≈0` 并标注"已纠缠"，概率 50/50。
4. **测量（7 min）**：打开采样对照，把 `shots` 从 16 调到 8192，观察频率逼近理论概率；说明"理想态向量、采样不坍缩态"。
5. **协议（10 min）**：`超密编码` / `量子隐形传态`；对比代码视图中的 OpenQASM 3 与 Qiskit。
6. **带走（5 min）**：点"分享"把链接发给学生，学生可自行改门并导出 QASM 做课后作业。

右栏"讲解"标签与讲解卡内置同一份课程路线；每个示例的讲解段落随回放游标自动切换。

## 模拟语义与边界

- 理想态向量模拟，双 `Float64Array(re/im)`，大端基态索引（`q0` 为最高位），逐列输出 `steps[]`，复杂度 `O(cols·2^n)`，支持 1–10 比特、最多 100 列。
- `MEASURE` 仅作末端标记；统计来自末态概率与固定 seed 的逆 CDF 采样，**不坍缩态向量**。
- 中途测量坍缩、经典反馈、噪声与真机后端留作后续扩展（见 `docs/DEVELOPMENT.md` 第 9 节）。
- 恢复优先级：分享链接 > 本地自动保存 > 默认 Bell 示例。

## 目录结构

```text
src/
  core/        零依赖纯 TS 量子引擎（复数、门矩阵、校验、编译、模拟、可观测量、采样、QASM、分享）
  store/       zustand 线路状态与 UI 状态、localStorage 持久化
  hooks/       回放、拖放载荷
  examples/    13 个教学示例与课程 DSL、讲解卡数据
  components/  layout / circuit / panels / visuals / ui
  styles/      设计 Token（深/亮主题）与全局样式
docs/DEVELOPMENT.md   阶段计划与验收标准
docs/DEPLOY_CFFF.md   CFFF 内网 / 静态服务器 / Docker 部署指南
deploy/               Nginx 与 Docker 部署配置
```

## 参考来源

- [Fraunhofer-AISEC/qml-playground](https://github.com/Fraunhofer-AISEC/qml-playground) — 参数化量子线路、dial / Bloch 路径追踪的教学可视化思路
- Quirk — 列式线路与内联显示（Chance / Bloch / Amps / Phase / Density）
- IBM Quantum Learning — 相位盘、q-sphere 与布洛赫球的视觉语言
- OpenQASM 3 与 Qiskit — 代码导出目标格式
