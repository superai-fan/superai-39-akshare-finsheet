import Papa from 'papaparse';
import type {
  CompanyDataset,
  ComputedPeriodMetrics,
  FinancialPeriodRaw,
  HealthAlert,
} from '../types/finsheet';

export const COMPLIANCE_NOTICE =
  '本工具仅提供公开财务报表数据整理与指标计算，仅供参考，不构成任何投资建议';

const FIELD_ALIASES: Record<keyof FinancialPeriodRaw | 'company' | 'code', string[]> = {
  period: [
    '报告期',
    '报告日期',
    '日期',
    '年份',
    '会计期间',
    '期间',
    'report_date',
    'reportdate',
    'period',
    'year',
    'date',
  ],
  company: [
    '公司名称',
    '企业名称',
    '公司',
    '主体',
    '证券简称',
    'security_name_abbr',
    'company',
    'company_name',
    'entity',
    'name',
  ],
  code: ['证券代码', '公司代码', '代码', 'security_code', 'symbol', 'code'],
  revenue: [
    '营业总收入',
    '营业收入',
    '主营业务收入',
    '营收',
    'total_operate_income',
    'operate_income',
    'revenue',
    'total_revenue',
  ],
  operatingCost: [
    '营业成本',
    '营业总成本',
    '主营业务成本',
    'operate_cost',
    'operating_cost',
    'cost_of_revenue',
    'cost',
  ],
  grossProfit: ['毛利润', '毛利', 'gross_profit', 'grossprofit'],
  operatingProfit: ['营业利润', 'operate_profit', 'operating_profit'],
  netProfit: [
    '归属于母公司所有者的净利润',
    '归属于母公司股东的净利润',
    '归母净利润',
    '净利润',
    'parent_netprofit',
    'netprofit',
    'net_profit',
    'netincome',
    'net_income',
  ],
  rdExpense: ['研发费用', 'research_expense', 'rd_expense', 'rdexpense'],
  sellingExpense: ['销售费用', 'sale_expense', 'selling_expense'],
  adminExpense: ['管理费用', 'manage_expense', 'admin_expense'],
  financeExpense: ['财务费用', 'finance_expense'],
  totalAssets: ['资产总计', '总资产', 'total_assets', 'totalassets', 'assets'],
  totalLiabilities: [
    '负债合计',
    '负债总计',
    '总负债',
    'total_liabilities',
    'totalliabilities',
    'liabilities',
  ],
  totalEquity: [
    '所有者权益合计',
    '股东权益合计',
    '归属于母公司股东权益合计',
    '归母净资产',
    '净资产',
    'total_equity',
    'total_parent_equity',
    'totalequity',
    'equity',
  ],
  currentAssets: [
    '流动资产合计',
    '流动资产',
    'total_current_assets',
    'current_assets',
    'currentassets',
  ],
  currentLiabilities: [
    '流动负债合计',
    '流动负债',
    'total_current_liab',
    'total_current_liabilities',
    'current_liabilities',
    'currentliabilities',
  ],
  cashAndEquivalents: [
    '货币资金',
    '现金及现金等价物',
    '期末现金及现金等价物余额',
    'monetaryfunds',
    'cash_and_equivalents',
    'cash',
  ],
  accountsReceivable: [
    '应收账款',
    '应收票据及应收账款',
    'accounts_rece',
    'accounts_receivable',
    'receivables',
  ],
  inventory: ['存货', 'inventory', 'inventories'],
  operatingCashFlow: [
    '经营活动产生的现金流量净额',
    '经营性现金流净额',
    '经营现金流净额',
    '经营性现金流',
    '经营现金流',
    'netcash_operate',
    'operating_cash_flow',
    'operatingcashflow',
    'ocf',
  ],
  investingCashFlow: [
    '投资活动产生的现金流量净额',
    '投资性现金流净额',
    '投资现金流',
    'netcash_invest',
    'investing_cash_flow',
  ],
  financingCashFlow: [
    '筹资活动产生的现金流量净额',
    '筹资性现金流净额',
    '筹资现金流',
    'netcash_finance',
    'financing_cash_flow',
  ],
  capex: [
    '购建固定资产、无形资产和其他长期资产支付的现金',
    '购建固定资产支付的现金',
    '资本开支',
    '资本性支出',
    'construct_long_asset',
    'capex',
    'capital_expenditure',
  ],
};

function normalizeHeader(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s()（）【】[\]：:]+/g, '');
}

const NORMALIZED_ALIAS_MAP: Map<string, keyof FinancialPeriodRaw | 'company' | 'code'> =
  new Map();
(
  Object.entries(FIELD_ALIASES) as Array<
    [keyof FinancialPeriodRaw | 'company' | 'code', string[]]
  >
).forEach(([canonical, aliases]) => {
  NORMALIZED_ALIAS_MAP.set(normalizeHeader(canonical), canonical);
  aliases.forEach((alias) => {
    NORMALIZED_ALIAS_MAP.set(normalizeHeader(alias), canonical);
  });
});

export function parseNumericValue(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value !== 'string') {
    return 0;
  }
  const cleaned = value
    .trim()
    .replace(/[,，\s¥￥$元万元亿元]/g, '')
    .replace(/^--$|^-$|^N\/A$|^null$/i, '');
  if (!cleaned) {
    return 0;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function createEmptyRawPeriod(period: string): FinancialPeriodRaw {
  return {
    period,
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
  };
}

export function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return null;
  }
  return numerator / denominator;
}

export function computeYoY(current: number, previous: number | null): number | null {
  if (previous === null || !Number.isFinite(previous) || previous === 0) {
    return null;
  }
  return (current - previous) / Math.abs(previous);
}

export function computePeriodMetricsList(
  rawPeriods: FinancialPeriodRaw[]
): ComputedPeriodMetrics[] {
  const sorted = [...rawPeriods].sort((a, b) => a.period.localeCompare(b.period));

  return sorted.map((raw, idx) => {
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const effectiveGrossProfit =
      raw.grossProfit !== 0
        ? raw.grossProfit
        : raw.revenue !== 0 && raw.operatingCost !== 0
          ? raw.revenue - raw.operatingCost
          : raw.revenue - raw.operatingCost;
    const effectiveEquity =
      raw.totalEquity !== 0 ? raw.totalEquity : raw.totalAssets - raw.totalLiabilities;
    const effectiveLiabilities =
      raw.totalLiabilities !== 0
        ? raw.totalLiabilities
        : raw.totalAssets > 0 && effectiveEquity !== 0
          ? raw.totalAssets - effectiveEquity
          : 0;

    const normalizedRaw: FinancialPeriodRaw = {
      ...raw,
      grossProfit: effectiveGrossProfit,
      totalEquity: effectiveEquity,
      totalLiabilities: effectiveLiabilities,
    };

    const grossMargin = safeDivide(effectiveGrossProfit, normalizedRaw.revenue);
    const netMargin = safeDivide(normalizedRaw.netProfit, normalizedRaw.revenue);
    const assetTurnover = safeDivide(normalizedRaw.revenue, normalizedRaw.totalAssets);
    const equityMultiplier = safeDivide(normalizedRaw.totalAssets, normalizedRaw.totalEquity);
    const roe = safeDivide(normalizedRaw.netProfit, normalizedRaw.totalEquity);
    const dupontCheckRoe =
      netMargin !== null && assetTurnover !== null && equityMultiplier !== null
        ? netMargin * assetTurnover * equityMultiplier
        : null;

    const debtToAssetRatio = safeDivide(
      normalizedRaw.totalLiabilities,
      normalizedRaw.totalAssets
    );
    const currentRatio = safeDivide(
      normalizedRaw.currentAssets,
      normalizedRaw.currentLiabilities
    );
    const ocfToNetProfit =
      normalizedRaw.netProfit > 0
        ? safeDivide(normalizedRaw.operatingCashFlow, normalizedRaw.netProfit)
        : null;
    const freeCashFlow = normalizedRaw.operatingCashFlow - Math.abs(normalizedRaw.capex);

    return {
      period: normalizedRaw.period,
      raw: normalizedRaw,
      revenueYoY: computeYoY(normalizedRaw.revenue, prev ? prev.revenue : null),
      netProfitYoY: computeYoY(normalizedRaw.netProfit, prev ? prev.netProfit : null),
      receivablesYoY: computeYoY(
        normalizedRaw.accountsReceivable,
        prev ? prev.accountsReceivable : null
      ),
      inventoryYoY: computeYoY(normalizedRaw.inventory, prev ? prev.inventory : null),
      grossMargin,
      netMargin,
      roe,
      assetTurnover,
      equityMultiplier,
      dupontCheckRoe,
      debtToAssetRatio,
      currentRatio,
      ocfToNetProfit,
      freeCashFlow,
    };
  });
}

export interface AlertThresholds {
  debtWarnThreshold: number;
  ocfWarnRatio: number;
  receivableGapThreshold: number;
}

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = {
  debtWarnThreshold: 0.7,
  ocfWarnRatio: 0.8,
  receivableGapThreshold: 0.15,
};

export function detectHealthAlerts(
  companyName: string,
  periods: ComputedPeriodMetrics[],
  thresholds: AlertThresholds = DEFAULT_ALERT_THRESHOLDS
): HealthAlert[] {
  const alerts: HealthAlert[] = [];
  if (periods.length === 0) {
    return alerts;
  }

  periods.forEach((p, idx) => {
    const prev = idx > 0 ? periods[idx - 1] : null;

    // 1. 应收账款增速显著高于营收增速
    if (
      p.receivablesYoY !== null &&
      p.revenueYoY !== null &&
      p.receivablesYoY - p.revenueYoY > thresholds.receivableGapThreshold
    ) {
      const gap = (p.receivablesYoY - p.revenueYoY) * 100;
      alerts.push({
        id: `${companyName}-${p.period}-ar-gap`,
        companyName,
        period: p.period,
        severity: gap > 30 ? 'high' : 'medium',
        category: '营运质量',
        title: '应收账款增速明显快于营业收入',
        detail: `${p.period} 应收账款同比 ${(p.receivablesYoY * 100).toFixed(1)}%，高于同期营收同比 ${(p.revenueYoY * 100).toFixed(1)}% 达 ${gap.toFixed(1)} 个百分点，建议关注回款账期变化。`,
        metricLabel: '增速差值',
        metricValue: `+${gap.toFixed(1)} pp`,
      });
    }

    // 2. 存货同比异常攀升
    if (
      p.inventoryYoY !== null &&
      p.inventoryYoY > 0.25 &&
      (p.revenueYoY === null || p.inventoryYoY - p.revenueYoY > 0.15)
    ) {
      alerts.push({
        id: `${companyName}-${p.period}-inv-surge`,
        companyName,
        period: p.period,
        severity: p.inventoryYoY > 0.45 ? 'high' : 'medium',
        category: '库存周转',
        title: '存货规模同比增幅较大',
        detail: `${p.period} 存货同比增速达 ${(p.inventoryYoY * 100).toFixed(1)}%，高于同期营收变动节奏，需结合行业备货周期与库龄结构核实。`,
        metricLabel: '存货同比',
        metricValue: `+${(p.inventoryYoY * 100).toFixed(1)}%`,
      });
    }

    // 3. 经营性现金流低于归母净利润
    if (p.raw.netProfit > 0 && p.raw.operatingCashFlow < 0) {
      alerts.push({
        id: `${companyName}-${p.period}-ocf-neg`,
        companyName,
        period: p.period,
        severity: 'high',
        category: '现金流质量',
        title: '盈利状态下经营性现金流为负',
        detail: `${p.period} 归母净利润为 ${formatCompactNumber(p.raw.netProfit)}，但经营性现金流净额为 ${formatCompactNumber(p.raw.operatingCashFlow)}，利润现金含金量偏弱。`,
        metricLabel: '净现比',
        metricValue: p.ocfToNetProfit !== null ? `${p.ocfToNetProfit.toFixed(2)}x` : '负值',
      });
    } else if (
      p.ocfToNetProfit !== null &&
      p.ocfToNetProfit < thresholds.ocfWarnRatio
    ) {
      alerts.push({
        id: `${companyName}-${p.period}-ocf-low`,
        companyName,
        period: p.period,
        severity: 'medium',
        category: '现金流质量',
        title: '经营性现金流低于归母净利润',
        detail: `${p.period} 经营性现金流与归母净利润比值为 ${p.ocfToNetProfit.toFixed(2)}，低于 ${thresholds.ocfWarnRatio.toFixed(2)} 参考线。`,
        metricLabel: '净现比',
        metricValue: `${p.ocfToNetProfit.toFixed(2)}x`,
      });
    }

    // 4. 资产负债率偏高
    if (
      p.debtToAssetRatio !== null &&
      p.debtToAssetRatio > thresholds.debtWarnThreshold
    ) {
      alerts.push({
        id: `${companyName}-${p.period}-debt-high`,
        companyName,
        period: p.period,
        severity: p.debtToAssetRatio > 0.8 ? 'high' : 'medium',
        category: '资本结构',
        title: '资产负债率高于警戒阈值',
        detail: `${p.period} 资产负债率为 ${(p.debtToAssetRatio * 100).toFixed(1)}%，超过 ${(thresholds.debtWarnThreshold * 100).toFixed(0)}% 设定参考值。`,
        metricLabel: '资产负债率',
        metricValue: `${(p.debtToAssetRatio * 100).toFixed(1)}%`,
      });
    }

    // 5. 流动比率低于 1.0
    if (p.currentRatio !== null && p.currentRatio < 1.0) {
      alerts.push({
        id: `${companyName}-${p.period}-cr-low`,
        companyName,
        period: p.period,
        severity: 'high',
        category: '短期偿债',
        title: '流动比率低于 1.0 倍',
        detail: `${p.period} 流动资产低于流动负债（流动比率 ${p.currentRatio.toFixed(2)}），短期流动资金覆盖承压。`,
        metricLabel: '流动比率',
        metricValue: `${p.currentRatio.toFixed(2)}x`,
      });
    }

    // 6. 毛利率大幅下滑
    if (
      prev &&
      prev.grossMargin !== null &&
      p.grossMargin !== null &&
      p.grossMargin - prev.grossMargin < -0.05
    ) {
      const drop = (prev.grossMargin - p.grossMargin) * 100;
      alerts.push({
        id: `${companyName}-${p.period}-gm-drop`,
        companyName,
        period: p.period,
        severity: drop > 10 ? 'high' : 'medium',
        category: '盈利能力',
        title: '毛利率同比明显收窄',
        detail: `${p.period} 毛利率由上期 ${(prev.grossMargin * 100).toFixed(1)}% 降至 ${(p.grossMargin * 100).toFixed(1)}%（回落 ${drop.toFixed(1)} 个百分点）。`,
        metricLabel: '毛利率变动',
        metricValue: `-${drop.toFixed(1)} pp`,
      });
    }
  });

  // 按报告期倒序，再按严重程度排序
  const severityWeight: Record<HealthAlert['severity'], number> = {
    high: 0,
    medium: 1,
    info: 2,
  };
  return alerts.sort((a, b) => {
    const periodCmp = b.period.localeCompare(a.period);
    if (periodCmp !== 0) return periodCmp;
    return severityWeight[a.severity] - severityWeight[b.severity];
  });
}

export function buildCompanyDataset(
  params: {
    id?: string;
    name: string;
    code?: string;
    unitLabel?: string;
    sourceFile: string;
    rawPeriods: FinancialPeriodRaw[];
  },
  thresholds: AlertThresholds = DEFAULT_ALERT_THRESHOLDS
): CompanyDataset {
  const periods = computePeriodMetricsList(params.rawPeriods);
  const alerts = detectHealthAlerts(params.name, periods, thresholds);
  return {
    id: params.id || `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: params.name,
    code: params.code || '--',
    unitLabel: params.unitLabel || '亿元',
    sourceFile: params.sourceFile,
    importedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    periods,
    alerts,
  };
}

function mapObjectRowsToDatasets(
  rows: Record<string, unknown>[],
  defaultCompanyName: string,
  sourceFile: string,
  unitLabel: string,
  thresholds: AlertThresholds
): CompanyDataset[] {
  const grouped = new Map<
    string,
    { code: string; periods: Map<string, FinancialPeriodRaw> }
  >();

  rows.forEach((row) => {
    if (!row || typeof row !== 'object') return;

    let period = '';
    let companyName = defaultCompanyName;
    let code = '--';
    const numericFields: Partial<Record<keyof FinancialPeriodRaw, number>> = {};

    Object.entries(row).forEach(([rawKey, rawVal]) => {
      const canonical = NORMALIZED_ALIAS_MAP.get(normalizeHeader(rawKey));
      if (!canonical) return;

      if (canonical === 'period') {
        const s = String(rawVal ?? '').trim();
        if (s) period = s;
      } else if (canonical === 'company') {
        const s = String(rawVal ?? '').trim();
        if (s) companyName = s;
      } else if (canonical === 'code') {
        const s = String(rawVal ?? '').trim();
        if (s) code = s;
      } else {
        const n = parseNumericValue(rawVal);
        if (n !== 0 || String(rawVal ?? '').trim() === '0') {
          numericFields[canonical] = n;
        }
      }
    });

    if (!period) return;

    if (!grouped.has(companyName)) {
      grouped.set(companyName, { code, periods: new Map() });
    }
    const bucket = grouped.get(companyName)!;
    if (code !== '--') bucket.code = code;

    const existing = bucket.periods.get(period) || createEmptyRawPeriod(period);
    Object.entries(numericFields).forEach(([k, val]) => {
      if (typeof val === 'number' && Number.isFinite(val)) {
        (existing as unknown as Record<string, number | string>)[k] = val;
      }
    });
    bucket.periods.set(period, existing);
  });

  const results: CompanyDataset[] = [];
  grouped.forEach((bucket, name) => {
    const rawPeriods = Array.from(bucket.periods.values());
    if (rawPeriods.length > 0) {
      results.push(
        buildCompanyDataset(
          {
            name,
            code: bucket.code,
            unitLabel,
            sourceFile,
            rawPeriods,
          },
          thresholds
        )
      );
    }
  });

  return results;
}

export function parseFinancialFileContent(
  content: string,
  fileName: string,
  unitLabel = '亿元',
  thresholds: AlertThresholds = DEFAULT_ALERT_THRESHOLDS
): CompanyDataset[] {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error(`文件「${fileName}」内容为空`);
  }

  const baseName = fileName.replace(/\.(csv|tsv|json|txt)$/i, '') || '未命名企业';

  // JSON 解析分支
  if (fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error(`文件「${fileName}」不是有效的 JSON 财报文件`);
    }

    // 支持 { companies: [...] } 或 { name, periods: [...] } 或数组 [...]
    if (Array.isArray(parsed)) {
      // 检查是否是 CompanyDataset 风格数组 [{ name, periods: [...] }]
      if (
        parsed.length > 0 &&
        typeof parsed[0] === 'object' &&
        parsed[0] !== null &&
        'periods' in parsed[0] &&
        Array.isArray((parsed[0] as Record<string, unknown>).periods)
      ) {
        return parsed.flatMap((entry) => {
          const item = entry as Record<string, unknown>;
          const name = String(item.name || item.company || baseName);
          const rows = item.periods as Record<string, unknown>[];
          return mapObjectRowsToDatasets(
            rows,
            name,
            fileName,
            String(item.unitLabel || unitLabel),
            thresholds
          );
        });
      }
      const datasets = mapObjectRowsToDatasets(
        parsed as Record<string, unknown>[],
        baseName,
        fileName,
        unitLabel,
        thresholds
      );
      if (datasets.length === 0) {
        throw new Error(`未在「${fileName}」中识别到包含“报告期/period”列的财报记录`);
      }
      return datasets;
    }

    if (typeof parsed === 'object' && parsed !== null) {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj.companies)) {
        return (obj.companies as Record<string, unknown>[]).flatMap((entry) => {
          const name = String(entry.name || entry.company || baseName);
          const rows = Array.isArray(entry.periods)
            ? (entry.periods as Record<string, unknown>[])
            : [];
          return mapObjectRowsToDatasets(
            rows,
            name,
            fileName,
            String(entry.unitLabel || unitLabel),
            thresholds
          );
        });
      }
      const rows = Array.isArray(obj.records)
        ? (obj.records as Record<string, unknown>[])
        : Array.isArray(obj.periods)
          ? (obj.periods as Record<string, unknown>[])
          : Array.isArray(obj.data)
            ? (obj.data as Record<string, unknown>[])
            : [];
      if (rows.length > 0) {
        const name = String(obj.name || obj.company || baseName);
        const datasets = mapObjectRowsToDatasets(
          rows,
          name,
          fileName,
          String(obj.unitLabel || unitLabel),
          thresholds
        );
        if (datasets.length > 0) return datasets;
      }
      // 支持分表 JSON: { income: [...], balance: [...], cashflow: [...] }
      const mergedRows: Record<string, unknown>[] = [];
      ['income', 'balance', 'cashflow', '利润表', '资产负债表', '现金流量表'].forEach(
        (key) => {
          if (Array.isArray(obj[key])) {
            mergedRows.push(...(obj[key] as Record<string, unknown>[]));
          }
        }
      );
      if (mergedRows.length > 0) {
        const name = String(obj.name || obj.company || baseName);
        const datasets = mapObjectRowsToDatasets(
          mergedRows,
          name,
          fileName,
          unitLabel,
          thresholds
        );
        if (datasets.length > 0) return datasets;
      }
    }

    throw new Error(`未在「${fileName}」中识别到标准三表结构`);
  }

  // CSV / TSV 解析分支
  const delimiter = fileName.toLowerCase().endsWith('.tsv') ? '\t' : '';
  const result = Papa.parse<Record<string, unknown>>(trimmed, {
    header: true,
    skipEmptyLines: true,
    delimiter: delimiter || undefined,
  });

  if (result.data.length === 0) {
    throw new Error(`文件「${fileName}」中未解析到数据行`);
  }

  const datasets = mapObjectRowsToDatasets(
    result.data,
    baseName,
    fileName,
    unitLabel,
    thresholds
  );
  if (datasets.length === 0) {
    throw new Error(
      `未能识别「${fileName}」的表头，请确认包含“报告期”（或 period / REPORT_DATE）及财务科目列`
    );
  }
  return datasets;
}

export function mergeCompanyDatasets(
  existing: CompanyDataset[],
  incoming: CompanyDataset[],
  thresholds: AlertThresholds = DEFAULT_ALERT_THRESHOLDS
): CompanyDataset[] {
  const byName = new Map<string, CompanyDataset>();
  existing.forEach((item) => byName.set(item.name, item));

  incoming.forEach((inc) => {
    const found = byName.get(inc.name);
    if (!found) {
      byName.set(inc.name, inc);
      return;
    }
    // 按报告期合并三表字段（支持分次上传利润表、资产负债表、现金流量表）
    const periodMap = new Map<string, FinancialPeriodRaw>();
    found.periods.forEach((p) => periodMap.set(p.period, { ...p.raw }));
    inc.periods.forEach((p) => {
      const prev = periodMap.get(p.period) || createEmptyRawPeriod(p.period);
      const merged: FinancialPeriodRaw = { ...prev };
      (Object.keys(p.raw) as Array<keyof FinancialPeriodRaw>).forEach((k) => {
        if (k === 'period') return;
        const val = p.raw[k];
        if (typeof val === 'number' && val !== 0) {
          (merged as unknown as Record<string, number>)[k] = val;
        }
      });
      periodMap.set(p.period, merged);
    });

    byName.set(
      inc.name,
      buildCompanyDataset(
        {
          id: found.id,
          name: found.name,
          code: inc.code !== '--' ? inc.code : found.code,
          unitLabel: found.unitLabel,
          sourceFile: found.sourceFile.includes(inc.sourceFile)
            ? found.sourceFile
            : `${found.sourceFile} + ${inc.sourceFile}`,
          rawPeriods: Array.from(periodMap.values()),
        },
        thresholds
      )
    );
  });

  return Array.from(byName.values());
}

export function formatPercent(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return '--';
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatSignedPercent(value: number | null, digits = 1): string {
  if (value === null || !Number.isFinite(value)) return '--';
  const pct = value * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(digits)}%`;
}

export function formatRatio(value: number | null, digits = 2, suffix = 'x'): string {
  if (value === null || !Number.isFinite(value)) return '--';
  return `${value.toFixed(digits)}${suffix}`;
}

export function formatCompactNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '--';
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}
