import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type {
  CompanyDataset,
  ComputedPeriodMetrics,
  StatementCategory,
} from '../types/finsheet';
import {
  formatCompactNumber,
  formatPercent,
  formatRatio,
  formatSignedPercent,
} from '../utils/financialEngine';

interface ThreeStatementsViewProps {
  company: CompanyDataset;
}

interface LineItemDef {
  key: string;
  label: string;
  category: StatementCategory;
  isRatio?: boolean;
  isHighlight?: boolean;
  formula?: string;
  getValue: (p: ComputedPeriodMetrics) => string;
}

const STATEMENT_ITEMS: LineItemDef[] = [
  // 利润表
  {
    key: 'revenue',
    label: '营业收入',
    category: 'income',
    isHighlight: true,
    getValue: (p) => formatCompactNumber(p.raw.revenue),
  },
  {
    key: 'revenueYoY',
    label: '营业收入同比增速',
    category: 'income',
    isRatio: true,
    formula: '(本期营收 - 上期营收) / |上期营收|',
    getValue: (p) => formatSignedPercent(p.revenueYoY),
  },
  {
    key: 'operatingCost',
    label: '营业成本',
    category: 'income',
    getValue: (p) => formatCompactNumber(p.raw.operatingCost),
  },
  {
    key: 'grossProfit',
    label: '毛利润',
    category: 'income',
    formula: '营业收入 - 营业成本',
    getValue: (p) => formatCompactNumber(p.raw.grossProfit),
  },
  {
    key: 'grossMargin',
    label: '毛利率',
    category: 'income',
    isRatio: true,
    isHighlight: true,
    formula: '毛利润 / 营业收入',
    getValue: (p) => formatPercent(p.grossMargin),
  },
  {
    key: 'rdExpense',
    label: '研发费用',
    category: 'income',
    getValue: (p) => formatCompactNumber(p.raw.rdExpense),
  },
  {
    key: 'sellingExpense',
    label: '销售费用',
    category: 'income',
    getValue: (p) => formatCompactNumber(p.raw.sellingExpense),
  },
  {
    key: 'adminExpense',
    label: '管理费用',
    category: 'income',
    getValue: (p) => formatCompactNumber(p.raw.adminExpense),
  },
  {
    key: 'financeExpense',
    label: '财务费用',
    category: 'income',
    getValue: (p) => formatCompactNumber(p.raw.financeExpense),
  },
  {
    key: 'operatingProfit',
    label: '营业利润',
    category: 'income',
    getValue: (p) => formatCompactNumber(p.raw.operatingProfit),
  },
  {
    key: 'netProfit',
    label: '归母净利润',
    category: 'income',
    isHighlight: true,
    getValue: (p) => formatCompactNumber(p.raw.netProfit),
  },
  {
    key: 'netProfitYoY',
    label: '归母净利润同比增速',
    category: 'income',
    isRatio: true,
    formula: '(本期净利 - 上期净利) / |上期净利|',
    getValue: (p) => formatSignedPercent(p.netProfitYoY),
  },
  {
    key: 'netMargin',
    label: '销售净利率',
    category: 'income',
    isRatio: true,
    isHighlight: true,
    formula: '归母净利润 / 营业收入',
    getValue: (p) => formatPercent(p.netMargin),
  },
  // 资产负债表
  {
    key: 'totalAssets',
    label: '资产总计',
    category: 'balance',
    isHighlight: true,
    getValue: (p) => formatCompactNumber(p.raw.totalAssets),
  },
  {
    key: 'totalLiabilities',
    label: '负债合计',
    category: 'balance',
    getValue: (p) => formatCompactNumber(p.raw.totalLiabilities),
  },
  {
    key: 'totalEquity',
    label: '所有者权益合计',
    category: 'balance',
    isHighlight: true,
    getValue: (p) => formatCompactNumber(p.raw.totalEquity),
  },
  {
    key: 'currentAssets',
    label: '流动资产合计',
    category: 'balance',
    getValue: (p) => formatCompactNumber(p.raw.currentAssets),
  },
  {
    key: 'currentLiabilities',
    label: '流动负债合计',
    category: 'balance',
    getValue: (p) => formatCompactNumber(p.raw.currentLiabilities),
  },
  {
    key: 'cashAndEquivalents',
    label: '货币资金',
    category: 'balance',
    getValue: (p) => formatCompactNumber(p.raw.cashAndEquivalents),
  },
  {
    key: 'accountsReceivable',
    label: '应收账款',
    category: 'balance',
    getValue: (p) => formatCompactNumber(p.raw.accountsReceivable),
  },
  {
    key: 'receivablesYoY',
    label: '应收账款同比',
    category: 'balance',
    isRatio: true,
    getValue: (p) => formatSignedPercent(p.receivablesYoY),
  },
  {
    key: 'inventory',
    label: '存货',
    category: 'balance',
    getValue: (p) => formatCompactNumber(p.raw.inventory),
  },
  {
    key: 'inventoryYoY',
    label: '存货同比',
    category: 'balance',
    isRatio: true,
    getValue: (p) => formatSignedPercent(p.inventoryYoY),
  },
  {
    key: 'debtToAssetRatio',
    label: '资产负债率',
    category: 'balance',
    isRatio: true,
    isHighlight: true,
    formula: '负债合计 / 资产总计',
    getValue: (p) => formatPercent(p.debtToAssetRatio),
  },
  {
    key: 'currentRatio',
    label: '流动比率',
    category: 'balance',
    isRatio: true,
    isHighlight: true,
    formula: '流动资产 / 流动负债',
    getValue: (p) => formatRatio(p.currentRatio, 2, 'x'),
  },
  // 现金流量表
  {
    key: 'operatingCashFlow',
    label: '经营活动产生的现金流量净额',
    category: 'cashflow',
    isHighlight: true,
    getValue: (p) => formatCompactNumber(p.raw.operatingCashFlow),
  },
  {
    key: 'investingCashFlow',
    label: '投资活动产生的现金流量净额',
    category: 'cashflow',
    getValue: (p) => formatCompactNumber(p.raw.investingCashFlow),
  },
  {
    key: 'financingCashFlow',
    label: '筹资活动产生的现金流量净额',
    category: 'cashflow',
    getValue: (p) => formatCompactNumber(p.raw.financingCashFlow),
  },
  {
    key: 'capex',
    label: '资本开支（购建长期资产支付现金）',
    category: 'cashflow',
    getValue: (p) => formatCompactNumber(p.raw.capex),
  },
  {
    key: 'freeCashFlow',
    label: '自由现金流',
    category: 'cashflow',
    isHighlight: true,
    formula: '经营性现金流净额 - 资本开支',
    getValue: (p) => formatCompactNumber(p.freeCashFlow),
  },
  {
    key: 'ocfToNetProfit',
    label: '经营现金流 / 归母净利润（净现比）',
    category: 'cashflow',
    isRatio: true,
    isHighlight: true,
    formula: '经营性现金流净额 / 归母净利润',
    getValue: (p) => formatRatio(p.ocfToNetProfit, 2, 'x'),
  },
];

const CATEGORY_TABS: Array<{ id: StatementCategory; label: string }> = [
  { id: 'income', label: '利润表' },
  { id: 'balance', label: '资产负债表' },
  { id: 'cashflow', label: '现金流量表' },
];

export const ThreeStatementsView: React.FC<ThreeStatementsViewProps> = ({
  company,
}) => {
  const [category, setCategory] = useState<StatementCategory>('income');
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STATEMENT_ITEMS.filter((item) => {
      if (item.category !== category) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        (item.formula?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [category, query]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="inline-flex p-1 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-64">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索财务科目或公式..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
          />
        </div>
      </div>

      <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[12px] text-[#475569]">
                <th className="py-3 px-4 font-semibold min-w-[230px]">
                  财务科目（单位：{company.unitLabel} / 比率）
                </th>
                {company.periods.map((p) => (
                  <th
                    key={p.period}
                    className="py-3 px-4 font-semibold text-right tabular-nums whitespace-nowrap"
                  >
                    {p.period}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
              {filteredItems.map((item) => (
                <tr
                  key={item.key}
                  className={`hover:bg-[#F9FAFB] transition-colors ${
                    item.isHighlight ? 'bg-[#F9FAFB]/50' : ''
                  }`}
                >
                  <td className="py-2.5 px-4">
                    <div
                      className={`${
                        item.isHighlight
                          ? 'font-semibold text-[#0F172A]'
                          : 'text-[#475569]'
                      }`}
                    >
                      {item.label}
                    </div>
                    {item.formula && (
                      <div className="text-[11px] text-[#94A3B8] mt-0.5">
                        计算口径：{item.formula}
                      </div>
                    )}
                  </td>
                  {company.periods.map((p) => (
                    <td
                      key={`${item.key}-${p.period}`}
                      className={`py-2.5 px-4 text-right tabular-nums whitespace-nowrap ${
                        item.isHighlight
                          ? 'font-semibold text-[#0F172A]'
                          : 'text-[#475569]'
                      }`}
                    >
                      {item.getValue(p)}
                    </td>
                  ))}
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td
                    colSpan={company.periods.length + 1}
                    className="py-10 text-center text-[13px] text-[#94A3B8]"
                  >
                    未找到匹配的财务科目
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
