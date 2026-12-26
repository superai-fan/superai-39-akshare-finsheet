import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';

describe('SuperAI 财报看板通 App integration', () => {
  it('renders empty state on startup with compliance notice and icon, no preloaded fake data', () => {
    render(<App />);

    // 合规声明展示
    const notices = screen.getAllByText(
      '本工具仅提供公开财务报表数据整理与指标计算，仅供参考，不构成任何投资建议'
    );
    expect(notices.length).toBeGreaterThanOrEqual(1);

    // 左上角品牌图标
    const icon = screen.getByAltText('SuperAI 财报看板通');
    expect(icon).toHaveAttribute('src', './superai-icon.svg');

    // 初始空态（无预塞假数据）
    expect(screen.getByText('尚未载入财报数据')).toBeInTheDocument();
    expect(screen.queryByText('华芯精工（示例）')).not.toBeInTheDocument();
  });

  it('loads sample datasets on user click and switches across all workbench views', () => {
    render(<App />);

    const loadButtons = screen.getAllByRole('button', {
      name: /载入示例财报数据/,
    });
    fireEvent.click(loadButtons[0]);

    // 载入后显示示例公司与核心指标
    expect(screen.getAllByText('华芯精工（示例）').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('营收与归母净利润趋势')).toBeInTheDocument();

    // 切换至财务三表拆解
    fireEvent.click(screen.getByRole('button', { name: /财务三表拆解/ }));
    expect(screen.getByRole('button', { name: '利润表' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '资产负债表' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '现金流量表' })).toBeInTheDocument();

    // 切换至杜邦 ROE 拆解
    fireEvent.click(screen.getByRole('button', { name: /杜邦 ROE 拆解/ }));
    expect(screen.getByText('杜邦分析（ROE 三因子拆解）')).toBeInTheDocument();
    expect(screen.getByText('恒等验算精确一致')).toBeInTheDocument();

    // 切换至多期与多公司对比
    fireEvent.click(screen.getByRole('button', { name: /多期与多公司对比/ }));
    expect(screen.getByText('多公司与多期横向对比')).toBeInTheDocument();

    // 切换至健康度异常信号
    fireEvent.click(screen.getByRole('button', { name: /健康度异常信号/ }));
    expect(screen.getByText(/异常信号清单/)).toBeInTheDocument();
  });

  it('opens settings modal with empty credential defaults, password inputs, and closes on Escape', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /参数与服务设置/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const bridgeInput = screen.getByLabelText(/本地计算服务地址/) as HTMLInputElement;
    const llmUrlInput = screen.getByLabelText(/自定义摘要服务地址/) as HTMLInputElement;
    const keyInput = screen.getByLabelText(/服务访问密钥/) as HTMLInputElement;
    const modelInput = screen.getByLabelText(/模型名称/) as HTMLInputElement;

    expect(bridgeInput.value).toBe('');
    expect(bridgeInput.placeholder).toBe('http://127.0.0.1:11434/v1');
    expect(llmUrlInput.value).toBe('');
    expect(llmUrlInput.placeholder).toBe('https://api.example.com/v1');
    expect(keyInput.value).toBe('');
    expect(keyInput.type).toBe('password');
    expect(modelInput.value).toBe('');
    expect(modelInput.type).toBe('password');

    // 按 Escape 关闭弹窗
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
