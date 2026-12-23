import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../../App';
import { emptyCircuit } from '../../core/circuit';
import { useCircuitStore } from '../../store/useCircuitStore';
import { useUIStore } from '../../store/useUIStore';

function cell(col: number, wire: number) {
  return screen.getByRole('gridcell', { name: new RegExp(`第 ${col + 1} 列 q${wire}`) });
}

describe('编辑器交互闭环', () => {
  beforeEach(() => {
    localStorage.clear();
    useCircuitStore.setState({
      circuit: emptyCircuit(2, '交互测试'),
      past: [],
      future: [],
      selected: null,
      stepCursor: 0,
      shots: 1024,
      seed: 42,
    });
    useUIStore.setState({ activeTab: 'results', showCounts: false, presentationMode: false });
  });

  it('选中格子后点击门面板即可放置，概率立即更新', async () => {
    render(<App />);
    fireEvent.click(cell(0, 0));
    fireEvent.click(screen.getByTitle(/^H · 拖到画布/));
    const result = useCircuitStore.getState().circuit;
    expect(result.cols[0][0]?.kind === 'gate' && result.cols[0][0].op).toBe('H');
    await waitFor(() => expect(screen.getAllByText('50.0%').length).toBeGreaterThan(0));
  });

  it('放置 H + CNOT 后直方图出现 |00⟩ 与 |11⟩ 各 50%', async () => {
    render(<App />);
    fireEvent.click(cell(0, 0));
    fireEvent.click(screen.getByTitle(/^H · 拖到画布/));
    fireEvent.click(cell(1, 0));
    fireEvent.click(screen.getByTitle(/^CX · 拖到画布/));
    expect(screen.getAllByText('|00⟩').length).toBeGreaterThan(0);
    expect(screen.getAllByText('|11⟩').length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.getAllByText('50.0%').length).toBeGreaterThanOrEqual(2));
  });

  it('Delete 删除门，Ctrl+Z 恢复', () => {
    render(<App />);
    fireEvent.click(cell(0, 0));
    fireEvent.click(screen.getByTitle(/^H · 拖到画布/));
    fireEvent.click(cell(0, 0));
    fireEvent.keyDown(cell(0, 0), { key: 'Delete' });
    expect(useCircuitStore.getState().circuit.cols[0][0]).toBeNull();
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(useCircuitStore.getState().circuit.cols[0][0]?.kind).toBe('gate');
  });

  it('键盘 ←/→ 控制回放游标', () => {
    useCircuitStore.getState().placeGate(0, 0, 'H');
    render(<App />);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(useCircuitStore.getState().stepCursor).toBe(1);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(useCircuitStore.getState().stepCursor).toBe(0);
  });

  it('Bell 态回放时布洛赫球与游标线随步骤同步更新', async () => {
    useCircuitStore.getState().placeGate(0, 0, 'H');
    useCircuitStore.getState().placeGate(1, 0, 'CNOT');
    useCircuitStore.getState().setCursor(0);
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: '态' }));

    const cursorLine = () => container.querySelector('.cursor-line');
    expect(cursorLine()?.getAttribute('data-step-cursor')).toBe('0');
    expect(cell(0, 0).classList.contains('cursor-col')).toBe(false);
    await waitFor(() => expect(screen.getByText(/x=0\.000 y=0\.000 z=1\.000 · \|r\|=1\.000/)).toBeInTheDocument());

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(cursorLine()?.getAttribute('data-step-cursor')).toBe('1');
    expect(cell(0, 0).classList.contains('cursor-col')).toBe(true);
    await waitFor(() => expect(screen.getByText(/x=1\.000 y=0\.000 z=0\.000 · \|r\|=1\.000/)).toBeInTheDocument());

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(cursorLine()?.getAttribute('data-step-cursor')).toBe('2');
    expect(cell(1, 0).classList.contains('cursor-col')).toBe(true);
    await waitFor(() => expect(screen.getByText(/\|r\|=0\.000/)).toBeInTheDocument());
    expect(screen.getByText(/该比特已与其他比特纠缠/)).toBeInTheDocument();
  });

  it('选中 CNOT 后可点击「翻转控制 / 目标」', () => {
    useCircuitStore.getState().placeGate(0, 0, 'CNOT');
    render(<App />);
    fireEvent.click(cell(0, 0));
    fireEvent.click(screen.getByRole('button', { name: /翻转控制 \/ 目标/ }));
    const col = useCircuitStore.getState().circuit.cols[0];
    expect(col[0]?.kind === 'gate' && col[0].role).toBe('target');
    expect(col[1]?.kind === 'gate' && col[1].role).toBe('control');
  });

  it('点击左侧量子线初态标签切换 q0 为 |1⟩', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /切换 q0 初态，当前 \|0⟩/ }));
    expect(useCircuitStore.getState().circuit.initialState).toBe('10');
    await waitFor(() => expect(screen.getAllByText('|10⟩').length).toBeGreaterThan(0));
    expect(screen.getAllByText('100.0%').length).toBeGreaterThan(0);
  });

  it('参数门渲染旋钮 Dial 且滚轮可微调角度', () => {
    useCircuitStore.getState().placeGate(0, 0, 'RX');
    const { container } = render(<App />);
    const dial = container.querySelector('[data-gate-dial]');
    expect(dial).not.toBeNull();
    const gate = container.querySelector('.gate-chip.gate-dial') as HTMLElement;
    const before = (useCircuitStore.getState().circuit.cols[0][0] as { param: number }).param;
    fireEvent.wheel(gate, { deltaY: -100 });
    const after = (useCircuitStore.getState().circuit.cols[0][0] as { param: number }).param;
    expect(after).toBeCloseTo(before + Math.PI / 12, 6);
  });

  it('画布末端为每个比特渲染实时输出仪表，且布洛赫球渲染极点与演化轨迹', () => {
    useCircuitStore.getState().placeGate(0, 0, 'H');
    const { container } = render(<App />);
    expect(container.querySelectorAll('.wire-output')).toHaveLength(2);
    fireEvent.click(screen.getByRole('tab', { name: '态' }));
    expect(container.querySelector('[data-bloch-trajectory]')).not.toBeNull();
    const texts = Array.from(container.querySelectorAll('svg text')).map((el) => el.textContent);
    expect(texts).toContain('|0⟩');
    expect(texts).toContain('|1⟩');
  });

  it('点击投屏模式隐藏门面板并支持 Esc 退出', () => {
    const { container } = render(<App />);
    expect(screen.getByLabelText('门面板')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /投屏模式/ }));
    expect(container.querySelector('.app-shell.presentation')).not.toBeNull();
    expect(screen.queryByLabelText('门面板')).toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(container.querySelector('.app-shell.presentation')).toBeNull();
    expect(screen.getByLabelText('门面板')).toBeInTheDocument();
  });

  it('点击「测一次」展示单次坍缩结果，点击「恢复叠加」清除', () => {
    useCircuitStore.getState().placeGate(0, 0, 'H');
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /测一次/ }));
    const banner = container.querySelector('[data-collapse-result]');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toMatch(/q0=/);
    fireEvent.click(screen.getByRole('button', { name: /恢复叠加/ }));
    expect(container.querySelector('[data-collapse-result]')).toBeNull();
  });
});
