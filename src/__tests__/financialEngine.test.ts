import { describe, expect, it } from 'vitest';
import {
  buildCompanyDataset,
  computePeriodMetricsList,
  parseFinancialFileContent,
} from '../utils/financialEngine';
import { buildMarkdownReport, buildMetricsCsv } from '../utils/exporters';
import { createSampleDatasets } from '../utils/sampleData';

describe('financialEngine core calculations', () => {
  it('computes exact ratios and satisfies DuPont ROE identity', () => {
    const metrics = computePeriodMetricsList([
      {
        period: '2023年报',
        revenue: 100,
        operatingCost: 60,
        grossProfit: 40,
        operatingProfit: 18,
        netProfit: 15,
        rdExpense: 8,
        sellingExpense: 6,
        adminExpense: 5,
        financeExpense: 1,
        totalAssets: 200,
        totalLiabilities: 80,
        totalEquity: 120,
        currentAssets: 110,
        currentLiabilities: 55,
        cashAndEquivalents: 40,
        accountsReceivable: 20,
        inventory: 25,
        operatingCashFlow: 18,
        investingCashFlow: -10,
        financingCashFlow: -2,
        capex: 6,
      },
      {
        period: '2024年报',
        revenue: 120,
        operatingCost: 70,
        grossProfit: 50,
        operatingProfit: 22,
        netProfit: 18,
        rdExpense: 9,
        sellingExpense: 7,
        adminExpense: 5,
        financeExpense: 1,
        totalAssets: 240,
        totalLiabilities: 96,
        totalEquity: 144,
        currentAssets: 132,
        currentLiabilities: 60,
        cashAndEquivalents: 48,
        accountsReceivable: 22,
        inventory: 27,
        operatingCashFlow: 21.6,
        investingCashFlow: -12,
        financingCashFlow: -4,
        capex: 8,
      },
    ]);

    expect(metrics).toHaveLength(2);
    const y24 = metrics[1];
    expect(y24.revenueYoY).toBeCloseTo(0.2, 6);
    expect(y24.netProfitYoY).toBeCloseTo(0.2, 6);
    expect(y24.grossMargin).toBeCloseTo(50 / 120, 6);
    expect(y24.netMargin).toBeCloseTo(18 / 120, 6);
    expect(y24.assetTurnover).toBeCloseTo(120 / 240, 6);
    expect(y24.equityMultiplier).toBeCloseTo(240 / 144, 6);
    expect(y24.roe).toBeCloseTo(18 / 144, 6);
    expect(y24.dupontCheckRoe).toBeCloseTo(y24.roe!, 10);
    expect(y24.debtToAssetRatio).toBeCloseTo(0.4, 6);
    expect(y24.currentRatio).toBeCloseTo(2.2, 6);
    expect(y24.ocfToNetProfit).toBeCloseTo(1.2, 6);
    expect(y24.freeCashFlow).toBeCloseTo(13.6, 6);
  });

  it('parses Chinese CSV headers and triggers anomaly alerts when risk signals exist', () => {
    const csv = [
      '公司名称,报告期,营业收入,营业成本,归母净利润,资产总计,负债合计,所有者权益合计,流动资产合计,流动负债合计,应收账款,存货,经营活动产生的现金流量净额,资本开支',
      '测试制造,2023年报,100,65,10,200,130,70,80,75,20,20,10,5',
      '测试制造,2024年报,105,78,8,230,175,55,70,85,35,34,4,6',
    ].join('\n');

    const datasets = parseFinancialFileContent(csv, 'test.csv');
    expect(datasets).toHaveLength(1);
    const ds = datasets[0];
    expect(ds.name).toBe('测试制造');
    expect(ds.periods).toHaveLength(2);

    const titles = ds.alerts.map((a) => a.title);
    expect(titles).toContain('应收账款增速明显快于营业收入');
    expect(titles).toContain('存货规模同比增幅较大');
    expect(titles).toContain('经营性现金流低于归母净利润');
    expect(titles).toContain('资产负债率高于警戒阈值');
    expect(titles).toContain('流动比率低于 1.0 倍');
    expect(titles).toContain('毛利率同比明显收窄');
  });

  it('exports Markdown report with compliance notice and UTF-8 BOM CSV', () => {
    const samples = createSampleDatasets();
    const md = buildMarkdownReport(samples[0]);
    expect(md).toContain('华芯精工（示例）');
    expect(md).toContain('本工具仅提供公开财务报表数据整理与指标计算，仅供参考，不构成任何投资建议');
    expect(md).toContain('杜邦恒等验算');

    const csv = buildMetricsCsv(samples[0]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('营业收入(亿元)');
    expect(csv).toContain('2025年报');
  });

  it('handles zero denominators safely without NaN or Infinity', () => {
    const ds = buildCompanyDataset({
      name: '空值边界公司',
      sourceFile: 'zero.json',
      rawPeriods: [
        {
          period: '2024年报',
          revenue: 0,
          operatingCost: 0,
          grossProfit: 0,
          operatingProfit: 0,
          netProfit: 0,
          rdExpense: 0,
          sellingExpense: 0,
          adminExpense: 0,
          financeExpense: 0,
          totalAssets: 0,
          totalLiabilities: 0,
          totalEquity: 0,
          currentAssets: 0,
          currentLiabilities: 0,
          cashAndEquivalents: 0,
          accountsReceivable: 0,
          inventory: 0,
          operatingCashFlow: 0,
          investingCashFlow: 0,
          financingCashFlow: 0,
          capex: 0,
        },
      ],
    });
    const p = ds.periods[0];
    expect(p.grossMargin).toBeNull();
    expect(p.roe).toBeNull();
    expect(p.currentRatio).toBeNull();
    expect(p.debtToAssetRatio).toBeNull();
  });
});
