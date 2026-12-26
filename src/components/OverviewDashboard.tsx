import React from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActiveView, CompanyDataset } from '../types/finsheet';
import {
  formatCompactNumber,
  formatPercent,
  formatRatio,
  formatSignedPercent,
} from '../utils/financialEngine';

interface OverviewDashboardProps {
  company: CompanyDataset;
  onNavigate: (view: ActiveView) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  company,
  onNavigate,
}) => {
  const latest = company.periods[company.periods.length - 1];
  if (!latest) return null;

  const chartData = company.periods.map((p) => ({
    period: p.period,
    营业收入: Number(p.raw.revenue.toFixed(2)),
    归母净利润: Number(p.raw.netProfit.toFixed(2)),
    营收同比: p.revenueYoY !== null ? Number((p.revenueYoY * 100).toFixed(2)) : null,
    毛利率: p.grossMargin !== null ? Number((p.grossMargin * 100).toFixed(2)) : null,
    净利率: p.netMargin !== null ? Number((p.netMargin * 100).toFixed(2)) : null,
    ROE: p.roe !== null ? Number((p.roe * 100).toFixed(2)) : null,
    经营性现金流: Number(p.raw.operatingCashFlow.toFixed(2)),
    自由现金流: Number(p.freeCashFlow.toFixed(2)),
  }));

  const kpiCards = [
    {
      label: `营业收入（${company.unitLabel}）`,
      value: formatCompactNumber(latest.raw.revenue),
      subLabel: '同比增速',
      subValue: formatSignedPercent(latest.revenueYoY),
      positive: (latest.revenueYoY ?? 0) >= 0,
    },
    {
      label: `归母净利润（${company.unitLabel}）`,
      value: formatCompactNumber(latest.raw.netProfit),
      subLabel: '同比增速',
      subValue: formatSignedPercent(latest.netProfitYoY),
      positive: (latest.netProfitYoY ?? 0) >= 0,
    },
    {
      label: '毛利率 / 净利率',
      value: formatPercent(latest.grossMargin),
      subLabel: '销售净利率',
      subValue: formatPercent(latest.netMargin),
      positive: (latest.netMargin ?? 0) > 0,
    },
    {
      label: '净资产收益率 (ROE)',
      value: formatPercent(latest.roe),
      subLabel: '权益乘数',
      subValue: formatRatio(latest.equityMultiplier, 2, ' 倍'),
      positive: (latest.roe ?? 0) >= 0.1,
    },
    {
      label: '资产负债率',
      value: formatPercent(latest.debtToAssetRatio),
      subLabel: '流动比率',
      subValue: formatRatio(latest.currentRatio, 2, 'x'),
      positive: (latest.debtToAssetRatio ?? 0) <= 0.7 && (latest.currentRatio ?? 1) >= 1,
    },
    {
      label: `自由现金流（${company.unitLabel}）`,
      value: formatCompactNumber(latest.freeCashFlow),
      subLabel: '净现比 (OCF/净利)',
      subValue: formatRatio(latest.ocfToNetProfit, 2, 'x'),
      positive: latest.freeCashFlow >= 0 && (latest.ocfToNetProfit ?? 0) >= 0.8,
    },
  ];

  const latestAlerts = company.alerts.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* 核心指标卡片 */}
      <section aria-label="核心财务指标">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {kpiCards.map((card) => (
            <div
              key={card.label}
              className="p-4 rounded-xl bg-white border border-[#E5E7EB] flex flex-col justify-between"
            >
              <div className="text-[12px] text-[#475569] font-medium">
                {card.label}
              </div>
              <div className="mt-2 text-[24px] font-semibold text-[#0F172A] tabular-nums tracking-tight">
                {card.value}
              </div>
              <div className="mt-2 pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-[12px]">
                <span className="text-[#94A3B8]">{card.subLabel}</span>
                <span
                  className={`inline-flex items-center gap-0.5 font-medium tabular-nums ${
                    card.positive ? 'text-[#16A34A]' : 'text-amber-700'
                  }`}
                >
                  {card.positive ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {card.subValue}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 图表双列：营收利润规模趋势 + 盈利能力走势 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="p-5 rounded-xl bg-white border border-[#E5E7EB]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[14px] font-semibold text-[#0F172A]">
                营收与归母净利润趋势
              </h2>
              <p className="text-[12px] text-[#94A3B8]">
                多期规模变化（{company.unitLabel}）与营收同比增速（%）
              </p>
            </div>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  width={48}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  unit="%"
                  width={44}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  yAxisId="left"
                  dataKey="营业收入"
                  fill="#0F172A"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Bar
                  yAxisId="left"
                  dataKey="归母净利润"
                  fill="#94A3B8"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="营收同比"
                  stroke="#16A34A"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#16A34A' }}
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-[#E5E7EB]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[14px] font-semibold text-[#0F172A]">
                盈利能力指标走势
              </h2>
              <p className="text-[12px] text-[#94A3B8]">
                毛利率、销售净利率与 ROE 变动轨迹（%）
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dupont')}
              className="text-[12px] font-medium text-[#0F172A] hover:underline"
            >
              查看杜邦拆解 →
            </button>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="%" width={44} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="毛利率"
                  stroke="#0F172A"
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="净利率"
                  stroke="#475569"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="ROE"
                  stroke="#16A34A"
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 下排：现金流质量对比 + 健康度异常信号摘要 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 p-5 rounded-xl bg-white border border-[#E5E7EB]">
          <div className="mb-4">
            <h2 className="text-[14px] font-semibold text-[#0F172A]">
              利润现金含金量与自由现金流
            </h2>
            <p className="text-[12px] text-[#94A3B8]">
              对比归母净利润、经营性现金流净额与自由现金流（{company.unitLabel}）
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} width={48} />
                <ReferenceLine y={0} stroke="#94A3B8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="归母净利润" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="经营性现金流" fill="#0F172A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="自由现金流" fill="#16A34A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 p-5 rounded-xl bg-white border border-[#E5E7EB] flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-[14px] font-semibold text-[#0F172A]">
                财务健康度异常信号
              </h2>
              <p className="text-[12px] text-[#94A3B8]">
                基于客观财务指标阈值自动筛查
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="text-[12px] font-medium text-[#0F172A] hover:underline"
            >
              全部（{company.alerts.length}）
            </button>
          </div>

          {latestAlerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
              <CheckCircle2 className="w-7 h-7 text-[#16A34A] mb-2" />
              <div className="text-[13px] font-medium text-[#0F172A]">
                未触发预设异常风险信号
              </div>
              <p className="mt-1 text-[12px] text-[#94A3B8]">
                各报告期应收、存货、现金流与偿债比率均处于常规参考区间。
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1 overflow-y-auto">
              {latestAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="p-3 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <AlertTriangle
                        className={`w-3.5 h-3.5 shrink-0 ${
                          alert.severity === 'high' ? 'text-red-600' : 'text-amber-600'
                        }`}
                      />
                      <span className="text-[13px] font-medium text-[#0F172A] truncate">
                        {alert.title}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[#475569] shrink-0">
                      {alert.period}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-[#475569] leading-relaxed">
                    {alert.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
