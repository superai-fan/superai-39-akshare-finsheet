import type { CompanyDataset } from '../types/finsheet';
import {
  COMPLIANCE_NOTICE,
  formatCompactNumber,
  formatPercent,
  formatRatio,
  formatSignedPercent,
} from './financialEngine';

export function buildMarkdownReport(company: CompanyDataset): string {
  const latest = company.periods[company.periods.length - 1];
  const lines: string[] = [];

  lines.push(`# ${company.name} 公开财报结构化分析报告`);
  lines.push('');
  lines.push(`- 标的代码：${company.code}`);
  lines.push(`- 金额单位：${company.unitLabel}`);
  lines.push(
    `- 报告期范围：${company.periods[0]?.period ?? '--'} 至 ${latest?.period ?? '--'}（共 ${company.periods.length} 期）`
  );
  lines.push(`- 数据来源文件：${company.sourceFile}`);
  lines.push(`- 生成时间：${new Date().toLocaleString('zh-CN', { hour12: false })}`);
  lines.push('');

  lines.push('## 一、核心财务指标汇总');
  lines.push('');
  lines.push(
    `| 报告期 | 营业收入(${company.unitLabel}) | 营收同比 | 归母净利润(${company.unitLabel}) | 净利同比 | 毛利率 | 净利率 | ROE | 资产负债率 | 流动比率 | 净现比 | 自由现金流(${company.unitLabel}) |`
  );
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');

  company.periods.forEach((p) => {
    lines.push(
      `| ${p.period} | ${formatCompactNumber(p.raw.revenue)} | ${formatSignedPercent(p.revenueYoY)} | ${formatCompactNumber(p.raw.netProfit)} | ${formatSignedPercent(p.netProfitYoY)} | ${formatPercent(p.grossMargin)} | ${formatPercent(p.netMargin)} | ${formatPercent(p.roe)} | ${formatPercent(p.debtToAssetRatio)} | ${formatRatio(p.currentRatio)} | ${formatRatio(p.ocfToNetProfit)} | ${formatCompactNumber(p.freeCashFlow)} |`
    );
  });

  if (latest) {
    lines.push('');
    lines.push(`## 二、最新报告期（${latest.period}）ROE 杜邦拆解`);
    lines.push('');
    lines.push(`- **净资产收益率 (ROE)**：${formatPercent(latest.roe)}`);
    lines.push(`- **销售净利率**：${formatPercent(latest.netMargin)}`);
    lines.push(`- **总资产周转率**：${formatRatio(latest.assetTurnover, 3, ' 次')}`);
    lines.push(`- **权益乘数**：${formatRatio(latest.equityMultiplier, 3, ' 倍')}`);
    lines.push(
      `- **杜邦恒等验算（净利率 × 周转率 × 权益乘数）**：${formatPercent(latest.dupontCheckRoe)}`
    );
  }

  lines.push('');
  lines.push('## 三、财务健康度异常信号提示');
  lines.push('');
  if (company.alerts.length === 0) {
    lines.push('所载入报告期均未触发预设财务异常提示。');
  } else {
    company.alerts.forEach((a) => {
      const level = a.severity === 'high' ? '重点关注' : a.severity === 'medium' ? '中度提醒' : '一般提示';
      lines.push(`- [${level}][${a.period}][${a.category}] **${a.title}**（${a.metricLabel}：${a.metricValue}）— ${a.detail}`);
    });
  }

  lines.push('');
  lines.push('---');
  lines.push(`> 合规声明：${COMPLIANCE_NOTICE}`);
  lines.push('');

  return lines.join('\n');
}

export function buildMetricsCsv(company: CompanyDataset): string {
  const headers = [
    '公司名称',
    '代码',
    '报告期',
    `营业收入(${company.unitLabel})`,
    '营收同比(%)',
    `营业成本(${company.unitLabel})`,
    `归母净利润(${company.unitLabel})`,
    '归母净利同比(%)',
    '毛利率(%)',
    '净利率(%)',
    'ROE(%)',
    '总资产周转率(次)',
    '权益乘数(倍)',
    `总资产(${company.unitLabel})`,
    `总负债(${company.unitLabel})`,
    `所有者权益(${company.unitLabel})`,
    '资产负债率(%)',
    '流动比率',
    `应收账款(${company.unitLabel})`,
    `存货(${company.unitLabel})`,
    `经营性现金流(${company.unitLabel})`,
    '净现比',
    `资本开支(${company.unitLabel})`,
    `自由现金流(${company.unitLabel})`,
  ];

  const pct = (v: number | null) => (v === null ? '' : (v * 100).toFixed(2));
  const num = (v: number | null) => (v === null ? '' : v.toFixed(4));

  const rows = company.periods.map((p) => [
    company.name,
    company.code,
    p.period,
    p.raw.revenue.toFixed(2),
    pct(p.revenueYoY),
    p.raw.operatingCost.toFixed(2),
    p.raw.netProfit.toFixed(2),
    pct(p.netProfitYoY),
    pct(p.grossMargin),
    pct(p.netMargin),
    pct(p.roe),
    num(p.assetTurnover),
    num(p.equityMultiplier),
    p.raw.totalAssets.toFixed(2),
    p.raw.totalLiabilities.toFixed(2),
    p.raw.totalEquity.toFixed(2),
    pct(p.debtToAssetRatio),
    num(p.currentRatio),
    p.raw.accountsReceivable.toFixed(2),
    p.raw.inventory.toFixed(2),
    p.raw.operatingCashFlow.toFixed(2),
    num(p.ocfToNetProfit),
    p.raw.capex.toFixed(2),
    p.freeCashFlow.toFixed(2),
  ]);

  const escapeCell = (cell: string) => {
    if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
      return `"${cell.replace(/"/g, '""')}"`;
    }
    return cell;
  };

  // UTF-8 BOM 确保中文在表格软件中不乱码
  return (
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n')
  );
}

export function triggerTextDownload(
  content: string,
  fileName: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
