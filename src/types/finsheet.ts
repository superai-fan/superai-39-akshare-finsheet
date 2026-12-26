export type ActiveView =
  | 'overview'
  | 'statements'
  | 'dupont'
  | 'compare'
  | 'alerts';

export type StatementCategory = 'income' | 'balance' | 'cashflow';

export interface FinancialPeriodRaw {
  period: string;
  // 利润表
  revenue: number;
  operatingCost: number;
  grossProfit: number;
  operatingProfit: number;
  netProfit: number;
  rdExpense: number;
  sellingExpense: number;
  adminExpense: number;
  financeExpense: number;
  // 资产负债表
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  currentAssets: number;
  currentLiabilities: number;
  cashAndEquivalents: number;
  accountsReceivable: number;
  inventory: number;
  // 现金流量表
  operatingCashFlow: number;
  investingCashFlow: number;
  financingCashFlow: number;
  capex: number;
}

export interface ComputedPeriodMetrics {
  period: string;
  raw: FinancialPeriodRaw;
  revenueYoY: number | null;
  netProfitYoY: number | null;
  receivablesYoY: number | null;
  inventoryYoY: number | null;
  grossMargin: number | null;
  netMargin: number | null;
  roe: number | null;
  assetTurnover: number | null;
  equityMultiplier: number | null;
  dupontCheckRoe: number | null;
  debtToAssetRatio: number | null;
  currentRatio: number | null;
  ocfToNetProfit: number | null;
  freeCashFlow: number;
}

export type AlertSeverity = 'high' | 'medium' | 'info';

export interface HealthAlert {
  id: string;
  companyName: string;
  period: string;
  severity: AlertSeverity;
  category: string;
  title: string;
  detail: string;
  metricLabel: string;
  metricValue: string;
}

export interface CompanyDataset {
  id: string;
  name: string;
  code: string;
  unitLabel: string;
  sourceFile: string;
  importedAt: string;
  periods: ComputedPeriodMetrics[];
  alerts: HealthAlert[];
}

export interface AppSettings {
  bridgeBaseUrl: string;
  llmBaseUrl: string;
  llmApiKey: string;
  llmModel: string;
  unitLabel: string;
}

export interface AnalysisPreset {
  id: string;
  name: string;
  description: string;
  debtWarnThreshold: number;
  ocfWarnRatio: number;
  receivableGapThreshold: number;
}
